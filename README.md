python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cd frontend
npm install
npm run build
cd ..

Run Flask:
python app.py

Open:
http://127.0.0.1:5000

The SQLite database is `whiteboard.db`.
