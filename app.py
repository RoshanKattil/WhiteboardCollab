from datetime import datetime
import os

import bcrypt
from flask import Flask, jsonify, request, send_from_directory, session
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__, static_folder="frontend/dist", static_url_path="")
app.secret_key = "whiteboard-secret"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + os.path.join(app.root_path, "whiteboard.db")
db = SQLAlchemy(app)


class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True)
    password_hash = db.Column(db.String(200))


class Whiteboard(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    drawing_json = db.Column(db.Text)
    updated_at = db.Column(db.DateTime)


class Collaborator(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True)


def get_user():
    if "user_id" not in session:
        return None
    return db.session.get(User, session["user_id"])


def get_whiteboard():
    board = db.session.get(Whiteboard, 1)
    if not board:
        board = Whiteboard(id=1, drawing_json="", updated_at=datetime.now())
        db.session.add(board)
        db.session.commit()
    return board


def collaborators():
    users = Collaborator.query.all()
    names = []
    for user in users:
        names.append(user.username)
    return names


with app.app_context():
    db.create_all()
    get_whiteboard()


@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.get_json()
    username = data["username"]
    password = data["password"]

    if User.query.filter_by(username=username).first():
        return jsonify({})

    password_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    user = User(username=username, password_hash=password_hash)
    db.session.add(user)
    db.session.commit()
    session["user_id"] = user.id

    return jsonify({"id": user.id, "username": user.username})


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    user = User.query.filter_by(username=data["username"]).first()

    if user and bcrypt.checkpw(data["password"].encode("utf-8"), user.password_hash.encode("utf-8")):
        session["user_id"] = user.id
        return jsonify({"id": user.id, "username": user.username})

    return jsonify({})


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({})


@app.route("/api/me")
def me():
    user = get_user()
    if user:
        return jsonify({"id": user.id, "username": user.username})
    return jsonify({})


@app.route("/api/whiteboard")
def load_whiteboard():
    if not get_user():
        return jsonify({})

    board = get_whiteboard()
    return jsonify({"drawing_json": board.drawing_json, "updated_at": str(board.updated_at), "collaborators": collaborators()})


@app.route("/api/whiteboard", methods=["PUT"])
def save_whiteboard():
    user = get_user()
    if not user:
        return jsonify({})

    data = request.get_json()
    board = get_whiteboard()
    board.drawing_json = data["drawing_json"]
    board.updated_at = datetime.now()

    if not Collaborator.query.filter_by(username=user.username).first():
        db.session.add(Collaborator(username=user.username))

    db.session.commit()
    return jsonify({"saved": True, "updated_at": str(board.updated_at), "collaborators": collaborators()})


@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/<path:path>")
def frontend(path):
    file_path = os.path.join(app.static_folder, path)
    if os.path.exists(file_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    app.run(debug=True)
