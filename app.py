from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)
@app.route('/')
def index(): return send_from_directory('static','index.html')
@app.route('/api/status')
def status(): return jsonify({"loja":"Mercearia","online":True,"moeda":"MT"})
if __name__=='__main__': app.run(host='0.0.0.0', port=5000, debug=True)
