# ================== app.py ==================
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash
import random
import string
from datetime import datetime, timedelta
import json
import numpy as np

app = Flask(__name__)
CORS(app)

# ================= COLLABORATIVE FILTERING =================
def get_collaborative_score(team_id, players):
    """
    Compute a collaborative score for each player based on past match co-participation.
    Players who played more with the team get higher score.
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # 1️⃣ Get all players the team has played with
        cursor.execute("""
            SELECT pi.player_u_id AS player_id
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            WHERE b.u_id = %s AND pi.invitation_status='accepted'
        """, (team_id,))
        played_with = [r["player_id"] for r in cursor.fetchall()]

        scores = {}
        for p in players:
            # 2️⃣ Count how many times player played with this team
            count = played_with.count(p["id"])
            scores[p["id"]] = count

        # 3️⃣ Normalize scores to 0-1 range
        max_count = max(scores.values()) if scores else 1
        for pid in scores:
            scores[pid] = scores[pid] / max_count

        cursor.close()
        conn.close()
        return scores

    except Exception as e:
        print("COLLABORATIVE SCORE ERROR:", e)
        return {p["id"]: 0 for p in players}

def get_replacement_players(team_id, booking_id, rejected_player=None, limit=3):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # ----------------- TEAM INFO -----------------
        cursor.execute("SELECT u_location FROM users WHERE u_id=%s", (team_id,))
        team_user = cursor.fetchone()
        team_location = team_user["u_location"] if team_user else None

        team_pref = get_team_pref(team_id)

        # ----------------- REJECTED PLAYER POSITION -----------------
        rejected_position = None
        if rejected_player and rejected_player.get("position"):
            rejected_position = rejected_player["position"]

        # ----------------- FETCH ALL PLAYERS -----------------
        cursor.execute("""
            SELECT 
                u_id AS id,
                u_name AS name,
                player_position AS position,
                COALESCE(skill_level, 0.5) AS skill,
                COALESCE(avail_morning, 1) AS avail_morning,
                COALESCE(avail_afternoon, 1) AS avail_afternoon,
                COALESCE(avail_evening, 1) AS avail_evening,
                u_location AS location
            FROM users
            WHERE u_role = 'player'
        """)
        players = cursor.fetchall() or []

        # ----------------- FILTER BY SAME POSITION -----------------
        if rejected_position:
            players = [p for p in players if p.get("position") == rejected_position]

        # ----------------- EXCLUDE PLAYERS ALREADY INVITED FOR THIS BOOKING -----------------
        cursor.execute("""
            SELECT player_u_id
            FROM player_invitations
            WHERE b_id = %s
        """, (booking_id,))
        invited_players = {r["player_u_id"] for r in cursor.fetchall()}

        players = [p for p in players if p["id"] not in invited_players]

        # ----------------- COLLABORATIVE FILTERING -----------------
        cursor.execute("""
            SELECT b.u_id AS team_id, pi.player_u_id AS player_id
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            WHERE pi.invitation_status='accepted'
        """)
        interactions = cursor.fetchall()

        team_player_map = {}
        for row in interactions:
            tid = row["team_id"]
            pid = row["player_id"]
            team_player_map.setdefault(tid, set()).add(pid)

        target_team_players = team_player_map.get(team_id, set())

        # ----------------- SCORING -----------------
        scored_players = []
        for p in players:
            try:
                p_vec = np.array(encode_player(p["position"], float(p["skill"])))

                if team_pref:
                    team_vec = np.array(team_pref)
                    pos_sim = cosine_similarity(team_vec[:4], p_vec[:4])
                    skill_sim = max(0, 1 - abs(team_vec[-1] - p_vec[-1]))
                else:
                    pos_sim = 0.5
                    skill_sim = float(p["skill"])

                avail_score = max(p["avail_morning"], p["avail_afternoon"], p["avail_evening"])
                loc_score = 1 if team_location and p["location"] == team_location else 0.5

                # Collaborative filtering score
                cf_score = 0
                for tid, pset in team_player_map.items():
                    if tid == team_id:
                        continue
                    intersect = len(pset & target_team_players)
                    union = len(pset | target_team_players)
                    sim = intersect / union if union else 0
                    if sim > 0 and p["id"] in pset:
                        cf_score += sim

                score = (
                    pos_sim * 0.35 +
                    skill_sim * 0.20 +
                    avail_score * 0.10 +
                    loc_score * 0.10 +
                    cf_score * 0.25
                )

                p["score"] = round(score, 4)
                scored_players.append(p)

            except Exception as e_inner:
                print("REPLACEMENT PLAYER SCORE ERROR:", e_inner)

        scored_players.sort(key=lambda x: x["score"], reverse=True)
        top_replacements = scored_players[:limit]

        cursor.close()
        conn.close()
        return top_replacements

    except Exception as e:
        print("REPLACEMENT PLAYER ERROR:", e)
        return []
    
# ================= DATABASE CONNECTION =================
def get_db_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="buzz@1234",
        database="futsal_booking_system"
    )

# ================= RECOMMENDATION HELPERS =================
def encode_player(position, skill):
    """
    Vector format:
    [GK, DEF, STR, MID, skill]
    Position weighted higher than skill
    """
    pos_map = {
        "goalkeeper": [1, 0, 0, 0],
        "defender":   [0, 1, 0, 0],
        "striker":    [0, 0, 1, 0],
        "midfielder": [0, 0, 0, 1],
    }

    base = pos_map.get(position.lower(), [0, 0, 0, 0])

    # Weight position more
    weighted_base = [v * 3 for v in base]

    skill = max(0.0, min(1.0, float(skill)))

    return weighted_base + [skill]


def cosine_similarity(a, b):
    a = np.array(a)
    b = np.array(b)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))

def get_team_pref(team_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(
        "SELECT pref_vector FROM team_preferences WHERE team_id = %s",
        (team_id,)
    )
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    if row and row["pref_vector"]:
        return json.loads(row["pref_vector"])
    return None

def save_team_pref(team_id, vector):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO team_preferences (team_id, pref_vector)
        VALUES (%s, %s)
        ON DUPLICATE KEY UPDATE pref_vector = %s
    """, (
        team_id,
        json.dumps(vector),
        json.dumps(vector)
    ))
    conn.commit()
    cursor.close()
    conn.close()

def update_team_preference(team_id, player):
    new_vec = np.array(
        encode_player(player["position"], player.get("skill", 0.5))
    )

    old_vec = get_team_pref(team_id)

    if old_vec:
        old_vec = np.array(old_vec)
        merged = (old_vec * 0.7) + (new_vec * 0.3)
    else:
        merged = new_vec

    # Normalize vector (IMPORTANT for cosine similarity)
    norm = np.linalg.norm(merged)
    if norm != 0:
        merged = merged / norm

    save_team_pref(team_id, merged.tolist())

# ================= NOTIFICATIONS HELPERS =================
def create_notification(user_id, booking_id, message, data=None):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO notifications (user_id, booking_id, message, data, seen)
        VALUES (%s,%s,%s,%s,False)
    """, (user_id, booking_id, message, json.dumps(data) if data else None))
    conn.commit()
    cursor.close()
    conn.close()
# ================= TEST ROUTE =================
@app.route("/", methods=["GET"])
def home():
    return "Backend is running!"

# ================= REGISTER =================
# ================= REGISTER =================
@app.route("/api/users/register", methods=["POST"])
def register_user():
    try:
        data = request.get_json()
        name = data.get("u_name")
        email = data.get("u_email")
        password = data.get("u_password")
        role = data.get("u_role")
        contact = data.get("u_contact", "")
        location = data.get("u_location", "")
        player_position = data.get("player_position") if role == "player" else None
        skill_level = data.get("skill_level", 0.5)

        # ✅ Availability (default to all available if not provided)
        avail_morning = int(data.get("avail_morning", 1))
        avail_afternoon = int(data.get("avail_afternoon", 1))
        avail_evening = int(data.get("avail_evening", 1))

        if not name or not email or not password or not role:
            return jsonify({"message": "Missing required fields"}), 400

        hashed_password = generate_password_hash(password, method="pbkdf2:sha256")

        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT u_id FROM users WHERE u_email=%s", (email,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({"message": "Email already exists"}), 409

        cursor.execute("""
            INSERT INTO users
            (u_name, u_email, u_password, u_contact, u_role, u_location,
             player_position, skill_level, avail_morning, avail_afternoon, avail_evening)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (
            name, email, hashed_password, contact, role, location,
            player_position, skill_level,
            avail_morning, avail_afternoon, avail_evening
        ))

        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"message": "Registration successful"}), 201

    except Exception as e:
        print("REGISTER ERROR:", e)
        return jsonify({"message": "Server error"}), 500


# ================= LOGIN =================
@app.route("/api/users/login", methods=["POST"])
def login_user():
    try:
        data = request.get_json()
        email = data.get("u_email")
        password = data.get("u_password")

        if not email or not password:
            return jsonify({"message": "Email and password required"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE u_email=%s", (email,))
        user = cursor.fetchone()

        if not user or not check_password_hash(user["u_password"], password):
            cursor.close()
            conn.close()
            return jsonify({"message": "Invalid email or password"}), 401

        response = {
            "id": user["u_id"],
            "name": user["u_name"],
            "email": user["u_email"],
            "role": user["u_role"],
            "location": user["u_location"]
        }

        cursor.close()
        conn.close()
        return jsonify(response), 200

    except Exception as e:
        print("LOGIN ERROR:", e)
        return jsonify({"message": "Server error"}), 500

# ================= CREATE BOOKING =================
# ================= CREATE BOOKING =================
# ================= CREATE BOOKING =================
@app.route("/api/bookings", methods=["GET"])
def get_bookings():
    try:
        u_id = request.args.get("u_id")
        print("FETCH BOOKINGS FOR USER:", u_id)

        if not u_id:
            return jsonify([]), 200

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                b_id,
                b_reference,
                u_id,
                b_date,
                start_time,
                end_time,
                needs_players,
                num_players,
                players,
                status
            FROM bookings
            WHERE u_id = %s
            ORDER BY b_date DESC, start_time DESC
        """, (u_id,))

        bookings = cursor.fetchall()
        now = datetime.now()

        for booking in bookings:
            # ---------- Ensure start/end time are strings ----------
            booking["start_time"] = str(booking["start_time"])
            booking["end_time"] = str(booking["end_time"])

            # ---------- Auto update status ----------
            try:
                end_time = booking["end_time"]
                if len(end_time) == 5:  # HH:MM
                    end_time += ":00"

                booking_end = datetime.strptime(
                    f"{booking['b_date']} {end_time}",
                    "%Y-%m-%d %H:%M:%S"
                )

                if booking_end < now and booking["status"] == "upcoming":
                    cursor.execute("""
                        UPDATE bookings
                        SET status = 'completed'
                        WHERE b_id = %s
                    """, (booking["b_id"],))
                    conn.commit()
                    booking["status"] = "completed"
            except Exception as e:
                print("STATUS UPDATE ERROR:", e)

            # ---------- Ensure players JSON is always a list ----------
            raw_players = booking.get("players")
            if raw_players:
                try:
                    booking["players"] = json.loads(raw_players)
                    if not isinstance(booking["players"], list):
                        booking["players"] = []
                except:
                    booking["players"] = []
            else:
                booking["players"] = []

            # ---------- Fetch invited players safely ----------
            cursor.execute("""
                SELECT 
                    pi.player_u_id,
                    u.u_name AS name,
                    u.u_contact AS contact,
                    COALESCE(u.skill_level, 0.5) AS skill,
                    pi.position_needed,
                    pi.invitation_status
                FROM player_invitations pi
                LEFT JOIN users u ON pi.player_u_id = u.u_id
                WHERE pi.b_id = %s
            """, (booking["b_id"],))

            invited = cursor.fetchall() or []
            booking["invited_players"] = invited

            # ---------- Rejection info ----------
            rejected_count = sum(
                1 for p in invited if p.get("invitation_status") == "rejected"
            )
            booking["has_rejection"] = rejected_count > 0
            booking["rejected_count"] = rejected_count

        cursor.close()
        conn.close()

        return jsonify(bookings), 200

    except Exception as e:
        print("FETCH BOOKINGS ERROR:", e)
        return jsonify({"message": str(e)}), 500
    
# ========== GET BOOKED SLOTS BY DATE ==========
@app.route("/api/booked-slots/<date>", methods=["GET"])
def get_booked_slots(date):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # ✅ Only active bookings block slots
        cursor.execute("""
            SELECT start_time, end_time
            FROM bookings
            WHERE b_date = %s
            AND status != 'cancelled'
        """, (date,))

        slots = cursor.fetchall()

        for s in slots:
         s["start_time"] = str(s["start_time"])
         s["end_time"] = str(s["end_time"])

        cursor.close()
        conn.close()

        return jsonify(slots)

    except Exception as e:
        print("Booked slots error:", e)
        return jsonify({"error": str(e)}), 500
    
@app.route("/api/bookings", methods=["POST"])
def create_booking():
    try:
        data = request.get_json()

        u_id = data.get("u_id")
        b_date = data.get("b_date")
        start_time = data.get("start_time")
        end_time = data.get("end_time")
        needs_players = data.get("needs_players", False)
        num_players = data.get("num_players", 0)
        players = data.get("players", [])

        if not u_id or not b_date or not start_time or not end_time:
            return jsonify({"message": "Missing required fields"}), 400

        # generate booking reference
        reference = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            INSERT INTO bookings
            (b_reference, u_id, b_date, start_time, end_time, needs_players, num_players, players, status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'upcoming')
        """, (
            reference,
            u_id,
            b_date,
            start_time,
            end_time,
            needs_players,
            num_players,
            json.dumps(players)
        ))

        b_id = cursor.lastrowid

        # create invitations
        for p in players:
            cursor.execute("""
                INSERT INTO player_invitations
                (b_id, player_u_id, position_needed)
                VALUES (%s,%s,%s)
            """, (
                b_id,
                p["id"],
                p["position"]
            ))

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({
            "message": "Booking successful",
            "b_reference": reference
        }), 201

    except Exception as e:
        print("CREATE BOOKING ERROR:", e)
        return jsonify({"message": "Booking failed"}), 500
# ================= GET PLAYERS =================
# ================= GET PLAYERS =================
@app.route("/api/players", methods=["GET"])
def get_players():
    try:
        slot = request.args.get("slot")  # 'morning', 'afternoon', or 'evening'

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # ✅ Select players, handle NULL availability
        base_query = """
            SELECT 
                u_id AS id,
                u_name AS name,
                player_position AS position,
                COALESCE(skill_level, 0.5) AS skill,
                u_location AS location,
                COALESCE(avail_morning, 1) AS avail_morning,
                COALESCE(avail_afternoon, 1) AS avail_afternoon,
                COALESCE(avail_evening, 1) AS avail_evening
            FROM users
            WHERE u_role = 'player'
        """

        # Filter by slot if provided
        if slot in ["morning", "afternoon", "evening"]:
            base_query += f" AND COALESCE(avail_{slot}, 1) = 1"

        cursor.execute(base_query)
        players = cursor.fetchall() or []  # always a list

        cursor.close()
        conn.close()

        return jsonify(players), 200

    except Exception as e:
        print("FETCH PLAYERS ERROR:", e)
        return jsonify([]), 500  # return empty array if error


# ================= CHECK TEAM PREFERENCE =================
@app.route("/api/team/<int:team_id>/has-preference", methods=["GET"])
def has_team_preference(team_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT COUNT(*) AS count
            FROM bookings b
            WHERE b.u_id = %s AND b.needs_players = 1 AND JSON_LENGTH(b.players) > 0
        """, (team_id,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return jsonify({"hasPreference": result["count"] > 0}), 200
    except Exception as e:
        print("HAS PREFERENCE ERROR:", e)
        return jsonify({"message": str(e)}), 500

# ================= SMART RECOMMEND PLAYERS =================
# ================= SMART RECOMMEND PLAYERS =================
@app.route("/api/recommendations/<int:team_id>", methods=["GET"])
def recommend_players(team_id):
    try:
        b_date = request.args.get("b_date")
        start_time = request.args.get("start_time")

        # Determine booking period
        def get_period(hour):
            if 7 <= hour < 12:
                return "morning"
            elif 12 <= hour < 16:
                return "afternoon"
            elif 16 <= hour < 21:
                return "evening"
            return None

        booking_period = None
        if start_time:
            booking_period = get_period(int(start_time.split(":")[0]))

        team_pref = get_team_pref(team_id)

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Get team location
        cursor.execute("SELECT u_location FROM users WHERE u_id=%s", (team_id,))
        team_user = cursor.fetchone()
        team_location = team_user["u_location"] if team_user else None

        # Get needed positions from pending invitations
        cursor.execute("""
            SELECT position_needed
            FROM player_invitations
            WHERE invitation_status='pending'
            AND b_id IN (SELECT b_id FROM bookings WHERE u_id=%s)
        """, (team_id,))
        needed_positions = [r["position_needed"] for r in cursor.fetchall()]

        # Fetch all players
        cursor.execute("""
            SELECT 
                u_id AS id,
                u_name AS name,
                player_position AS position,
                COALESCE(skill_level, 0.5) AS skill,
                COALESCE(avail_morning, 1) AS avail_morning,
                COALESCE(avail_afternoon, 1) AS avail_afternoon,
                COALESCE(avail_evening, 1) AS avail_evening,
                u_location AS location
            FROM users
            WHERE u_role = 'player'
        """)
        players = cursor.fetchall() or []

        # Filter by availability period
        if booking_period:
            filtered = [p for p in players if p[f"avail_{booking_period}"] == 1]
            if filtered:
                players = filtered

        # ---------------- COLLABORATIVE FILTERING ----------------
        # Build team-player interaction: teams -> accepted players
        cursor.execute("""
            SELECT b.u_id AS team_id, pi.player_u_id AS player_id
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            WHERE pi.invitation_status='accepted'
        """)
        interactions = cursor.fetchall()

        team_player_map = {}
        for row in interactions:
            tid = row["team_id"]
            pid = row["player_id"]
            team_player_map.setdefault(tid, set()).add(pid)

        target_team_players = team_player_map.get(team_id, set())

        # Compute similarity with other teams (Jaccard)
        team_sim = {}
        for tid, pset in team_player_map.items():
            if tid == team_id:
                continue
            intersect = len(pset & target_team_players)
            union = len(pset | target_team_players)
            team_sim[tid] = intersect / union if union else 0

        # Aggregate recommendations from similar teams
        cf_scores = {}
        for tid, sim in team_sim.items():
            if sim <= 0:
                continue
            for pid in team_player_map[tid]:
                if pid not in target_team_players:
                    cf_scores[pid] = cf_scores.get(pid, 0) + sim

        # Map collaborative scores to players
        for p in players:
            p["cf_score"] = cf_scores.get(p["id"], 0)

        scored_players = []

        for p in players:
            try:
                # Encode player vector
                p_vec = np.array(encode_player(p["position"], float(p["skill"])))

                if team_pref:
                    team_vec = np.array(team_pref)

                    # Cosine similarity for position
                    pos_sim = cosine_similarity(team_vec[:4], p_vec[:4])

                    # Skill similarity
                    skill_sim = max(0, 1 - abs(team_vec[-1] - p_vec[-1]))
                else:
                    pos_sim = 0.5
                    skill_sim = float(p["skill"])

                # Availability score
                avail_score = 1
                if booking_period:
                    avail_score = p.get(f"avail_{booking_period}", 1)

                # Location score
                loc_score = 1 if team_location and p["location"] == team_location else 0.5

                # Position priority bonus
                position_bonus = 0
                if needed_positions and p["position"] in needed_positions:
                    position_bonus = 0.25

                # Final weighted score (add CF score with 20% weight)
                score = (
                    pos_sim * 0.35 +
                    skill_sim * 0.20 +
                    avail_score * 0.10 +
                    loc_score * 0.10 +
                    position_bonus +
                    p["cf_score"] * 0.25
                )

                p["score"] = round(score, 4)
                scored_players.append(p)

            except Exception as e_inner:
                print("PLAYER SCORE ERROR:", e_inner)

        # Sort players by final score
        scored_players.sort(key=lambda x: x["score"], reverse=True)

        top_5 = scored_players[:5]

        cursor.close()
        conn.close()

        return jsonify(top_5), 200

    except Exception as e:
        print("RECOMMENDATION ERROR:", e)
        return jsonify([]), 500
# ================= CANCEL BOOKING =================
# ================= CANCEL BOOKING =================
@app.route("/api/bookings/<int:b_id>/cancel", methods=["PUT"])
def cancel_booking(b_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT status FROM bookings WHERE b_id = %s", (b_id,))
        booking = cursor.fetchone()

        if not booking:
            return jsonify({"message": "Booking not found"}), 404

        if booking["status"] == "cancelled":
            return jsonify({"message": "Booking already cancelled"}), 400

        # Cancel booking
        cursor.execute("""
            UPDATE bookings
            SET status = 'cancelled'
            WHERE b_id = %s
        """, (b_id,))

        # Remove invitations
        cursor.execute("""
            DELETE FROM player_invitations
            WHERE b_id = %s
        """, (b_id,))

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({"message": "Booking cancelled successfully"}), 200

    except Exception as e:
        print("CANCEL BOOKING ERROR:", e)
        return jsonify({"message": str(e)}), 500

# ================= PLAYER INVITATIONS =================
@app.route("/api/player-invitations/<int:player_id>", methods=["GET"])
def get_player_invitations(player_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        now = datetime.now()

        # ================= AUTO EXPIRE PENDING FOR CURRENT PLAYER ONLY =================
        cursor.execute("""
            SELECT pi.pi_id, b.b_date, b.start_time
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            WHERE pi.invitation_status = 'pending'
              AND pi.player_u_id = %s
        """, (player_id,))

        pending = cursor.fetchall()

        for inv in pending:
            start = str(inv["start_time"])
            if len(start) == 5:  # e.g., "09:30" -> "09:30:00"
                start += ":00"

            match_dt = datetime.strptime(
                f'{inv["b_date"]} {start}',
                "%Y-%m-%d %H:%M:%S"
            )

            # expire if match is within 2 hours or already passed
            if now >= match_dt - timedelta(hours=2):
                cursor.execute("""
                    UPDATE player_invitations
                    SET invitation_status = 'expired'
                    WHERE pi_id = %s
                """, (inv["pi_id"],))

        conn.commit()

        # ================= NORMAL FETCH =================
        cursor.execute("""
            SELECT
                pi.pi_id,
                pi.invitation_status,
                pi.position_needed,
                b.b_date,
                b.start_time,
                b.end_time,
                u.u_name AS team_name,
                u.u_contact AS team_contact
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            JOIN users u ON b.u_id = u.u_id
            WHERE pi.player_u_id = %s
            ORDER BY b.b_date DESC, b.start_time DESC
        """, (player_id,))

        invitations = cursor.fetchall()

        # Convert datetime.time to string
        for inv in invitations:
            inv["start_time"] = str(inv["start_time"])
            inv["end_time"] = str(inv["end_time"])

        cursor.close()
        conn.close()

        return jsonify(invitations), 200

    except Exception as e:
        print("PLAYER INVITATION FETCH ERROR:", e)
        return jsonify([]), 500

# ================= UPDATE INVITATION STATUS =================
@app.route("/api/player-invitations/<int:pi_id>/status", methods=["PUT"])
def update_invitation_status(pi_id):
    try:
        data = request.get_json()
        status = data.get("status")

        if status not in ["accepted", "rejected"]:
            return jsonify({"message": "Invalid status"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT invitation_status, b_id, player_u_id, position_needed
            FROM player_invitations
            WHERE pi_id = %s
        """, (pi_id,))
        inv = cursor.fetchone()

        if not inv:
            cursor.close()
            conn.close()
            return jsonify({"message": "Invitation not found"}), 404

        if inv["invitation_status"] == "expired":
            cursor.close()
            conn.close()
            return jsonify({"message": "Invitation already expired"}), 400

        cursor.execute(
            "UPDATE player_invitations SET invitation_status = %s WHERE pi_id = %s",
            (status, pi_id)
        )
        conn.commit()

        booking_id = inv["b_id"]
        player_id = inv["player_u_id"]

        cursor.execute("SELECT u_id FROM bookings WHERE b_id = %s", (booking_id,))
        team = cursor.fetchone()
        team_id = team["u_id"] if team else None

        cursor.execute("""
            SELECT player_position AS position, skill_level AS skill
            FROM users
            WHERE u_id = %s
        """, (player_id,))
        player_details = cursor.fetchone() or {"position": None, "skill": None}

        # ================= HANDLE ACCEPT =================
        if team_id and status == "accepted":
            message = f"Player {player_id} accepted your invitation"
            update_team_preference(team_id, player_details)
            create_notification(team_id, booking_id, message)

        # ================= HANDLE REJECT =================
        if team_id and status == "rejected":
            message = f"Player {player_id} rejected your invitation"
            replacements = get_replacement_players(
                team_id,
                booking_id,
                rejected_player=player_details,
                limit=3
            )

            create_notification(team_id, booking_id, message, {"replacements": replacements})

        cursor.close()
        conn.close()

        return jsonify({"message": f"Invitation {status} successfully"}), 200

    except Exception as e:
        print("INVITATION STATUS ERROR:", e)
        return jsonify({"message": "Failed to update invitation status"}), 500
    
# ================= GET USER PROFILE =================
@app.route("/api/users/<int:user_id>", methods=["GET"])
def get_user_profile(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                u_id,
                u_name,
                u_email,
                u_contact,
                u_location,
                player_position,
                skill_level
            FROM users
            WHERE u_id = %s
        """, (user_id,))

        user = cursor.fetchone()

        cursor.close()
        conn.close()

        if not user:
            return jsonify({"message": "User not found"}), 404

        return jsonify(user), 200

    except Exception as e:
        print("USER PROFILE ERROR:", e)
        return jsonify({"message": "Failed to fetch profile"}), 500

#================== AVAILABILITY================
@app.route("/api/player/availability/<int:u_id>", methods=["PUT"])
def update_player_availability(u_id):
    try:
        data = request.json

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            UPDATE users
            SET avail_morning=%s, avail_afternoon=%s, avail_evening=%s
            WHERE u_id=%s
        """, (
            data["morning"],
            data["afternoon"],
            data["evening"],
            u_id
        ))

        conn.commit()
        cursor.close()
        conn.close()

        return jsonify({"message": "Availability updated"}), 200

    except Exception as e:
        print("AVAILABILITY ERROR:", e)
        return jsonify({"message": "Failed"}), 500
    
@app.route("/api/notifications", methods=["GET"])
def get_notifications():
    u_id = request.args.get("u_id")

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT *
        FROM notifications
        WHERE user_id = %s
        ORDER BY created_at DESC
    """, (u_id,))

    notes = cursor.fetchall()

    for n in notes:
        if n["data"]:
            try:
                n["data"] = json.loads(n["data"])
            except:
                n["data"] = None

    cursor.close()
    conn.close()

    return jsonify(notes)

@app.route("/api/invite-replacement", methods=["POST"])
def invite_replacement():
    try:
        data = request.get_json()
        player_id = data.get("player_id")
        booking_id = data.get("b_id")
        position = data.get("position")

        if not all([player_id, booking_id, position]):
            return jsonify({"message": "Missing required data"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Check if player already has an invitation
        cursor.execute("""
            SELECT * FROM player_invitations
            WHERE player_u_id=%s AND b_id=%s
        """, (player_id, booking_id))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({"message": "Player already invited"}), 400

        # Create new invitation
        cursor.execute("""
            INSERT INTO player_invitations
            (player_u_id, b_id, position_needed, invitation_status)
            VALUES (%s, %s, %s, 'pending')
        """, (player_id, booking_id, position))
        conn.commit()

        cursor.close()
        conn.close()

        return jsonify({"message": "Invitation sent successfully"}), 201

    except Exception as e:
        print("INVITE REPLACEMENT ERROR:", e)
        return jsonify({"message": "Failed to invite player"}), 500

@app.route("/api/replacements/<int:booking_id>", methods=["GET"])
def get_replacements_for_booking(booking_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT data
            FROM notifications
            WHERE booking_id = %s
            AND data IS NOT NULL
            ORDER BY created_at DESC
            LIMIT 1
        """, (booking_id,))

        row = cursor.fetchone()

        cursor.close()
        conn.close()

        if row and row["data"]:
            data = json.loads(row["data"])
            return jsonify(data.get("replacements", []))

        return jsonify([])

    except Exception as e:
        print("GET REPLACEMENTS ERROR:", e)
        return jsonify([])

# ================== PLAYER HISTORY API ==================
# ================== PLAYER HISTORY API (ACCEPTED/COMPLETED GAMES) ==================
@app.route("/api/player-history/<int:player_id>", methods=["GET"])
def get_player_history(player_id):
    """
    Fetch all completed matches a player has accepted, ignoring rejected or pending.
    Position removed. Status is shown as 'completed'.
    """
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT 
                pi.pi_id AS invitation_id,
                b.b_id AS booking_id,
                b.b_date,
                b.start_time,
                b.end_time,
                u.u_name AS team_name
            FROM player_invitations pi
            JOIN bookings b ON pi.b_id = b.b_id
            JOIN users u ON b.u_id = u.u_id
            WHERE pi.player_u_id = %s AND pi.invitation_status = 'accepted'
            ORDER BY b.b_date DESC, b.start_time DESC
        """

        cursor.execute(query, (player_id,))
        history = cursor.fetchall()

        # Convert datetime.time to string for JSON
        for h in history:
            h["start_time"] = str(h["start_time"])
            h["end_time"] = str(h["end_time"])
            h["status"] = "completed"  # replace 'accepted' with 'completed'

        cursor.close()
        conn.close()

        return jsonify(history), 200

    except Exception as e:
        print("PLAYER HISTORY ERROR:", e)
        return jsonify({"message": "Server error"}), 500

# ================= ADMIN: GET ALL USERS =================
@app.route("/api/users", methods=["GET"])
def admin_get_users():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                u_id AS id,
                u_name AS name,
                u_email AS email,
                u_role AS role,
                u_location AS location
            FROM users
            ORDER BY u_id DESC
        """)

        users = cursor.fetchall()

        cursor.close()
        conn.close()

        return jsonify(users), 200

    except Exception as e:
        print("ADMIN USERS ERROR:", e)
        return jsonify([]), 500
    
# ================= ADMIN: GET ALL TEAMS =================
@app.route("/api/teams", methods=["GET"])
def admin_get_teams():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                u.u_id AS id,
                u.u_name AS team_name,
                u.u_contact AS contact,
                u.u_location AS location,
                COUNT(pi.player_u_id) AS players
            FROM users u
            LEFT JOIN bookings b ON b.u_id = u.u_id
            LEFT JOIN player_invitations pi ON pi.b_id = b.b_id
            WHERE u.u_role = 'team'
            GROUP BY u.u_id
            ORDER BY u.u_id DESC
        """)

        teams = cursor.fetchall()

        cursor.close()
        conn.close()

        return jsonify(teams), 200

    except Exception as e:
        print("ADMIN TEAMS ERROR:", e)
        return jsonify([]), 500

# ================= ADMIN SUMMARY =================
@app.route("/api/admin/summary", methods=["GET"])
def admin_summary():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Total bookings
        cursor.execute("SELECT COUNT(*) AS total FROM bookings")
        total_bookings = cursor.fetchone()["total"]

        # Total teams
        cursor.execute("SELECT COUNT(*) AS total FROM users WHERE u_role='team'")
        total_teams = cursor.fetchone()["total"]

        # Total players
        cursor.execute("SELECT COUNT(*) AS total FROM users WHERE u_role='player'")
        total_players = cursor.fetchone()["total"]

        cursor.close()
        conn.close()

        return jsonify({
            "total_bookings": total_bookings,
            "total_teams": total_teams,
            "total_players": total_players
        }), 200

    except Exception as e:
        print("ADMIN SUMMARY ERROR:", e)
        return jsonify({}), 500


# ================= ADMIN: GET ALL BOOKINGS =================
@app.route("/api/admin/bookings", methods=["GET"])
def admin_get_bookings():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                b.b_id,
                u.u_name AS team_name,
                b.b_date,
                b.start_time,
                b.end_time,
                b.status
            FROM bookings b
            JOIN users u ON b.u_id = u.u_id
            ORDER BY b.b_date DESC, b.start_time DESC
        """)

        bookings = cursor.fetchall()

        for b in bookings:
            b["start_time"] = str(b["start_time"])
            b["end_time"] = str(b["end_time"])

        cursor.close()
        conn.close()

        return jsonify(bookings), 200

    except Exception as e:
        print("ADMIN BOOKINGS ERROR:", e)
        return jsonify([]), 500

# ================= RUN SERVER =================
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
