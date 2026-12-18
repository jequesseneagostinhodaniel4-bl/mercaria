import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, make_response
from flask_cors import CORS

load_dotenv()

app = Flask(__name__, static_folder="static", static_url_path="")
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "chave-padrao-muda-isso")
CORS(app)

vendas_db = []
saidas_db = []

@app.route("/")
def index():
    return send_from_directory("static", "index.html")

# --- CORRECAO PWA - O Chrome precisa destes 4 ficheiros com o tipo certo ---
@app.route("/manifest.json")
def manifest():
    resp = make_response(send_from_directory("static", "manifest.json"))
    resp.headers["Content-Type"] = "application/manifest+json"
    return resp

@app.route("/sw.js")
def service_worker():
    resp = make_response(send_from_directory("static", "sw.js"))
    resp.headers["Content-Type"] = "application/javascript"
    resp.headers["Service-Worker-Allowed"] = "/"
    resp.headers["Cache-Control"] = "no-cache"
    return resp

@app.route("/icon-192.png")
def icon192():
    return send_from_directory("static", "icon-192.png", mimetype="image/png")

@app.route("/icon-512.png")
def icon512():
    return send_from_directory("static", "icon-512.png", mimetype="image/png")
# --- FIM CORRECAO PWA ---

@app.route("/api/status")
def status():
    return jsonify({"loja": "Mercearia", "online": True, "moeda": "MT"})

@app.route("/api/financas")
def financas():
    total_entradas = sum(v.get("total", 0) for v in vendas_db)
    total_saidas = sum(s.get("valor", 0) for s in saidas_db)
    lucro = total_entradas - total_saidas
    return jsonify(
        {
            "entradas": total_entradas,
            "saidas": total_saidas,
            "lucro": lucro,
            "caixa": lucro,
            "total_vendas": len(vendas_db),
        }
    )

@app.route("/api/saidas", methods=["GET", "POST"])
def saidas():
    if request.method == "POST":
        dados = request.get_json()
        saidas_db.append(dados)
        return jsonify({"ok": True, "mensagem": "Saida registada"})
    return jsonify(saidas_db)

@app.route("/api/vendas", methods=["GET", "POST"])
def vendas():
    if request.method == "POST":
        dados = request.get_json()
        vendas_db.append(dados)
        return jsonify({"ok": True, "mensagem": "Venda registada"})
    return jsonify(vendas_db)

@app.route("/api/caixa")
def caixa():
    total_entradas = sum(v.get("total", 0) for v in vendas_db)
    total_saidas = sum(s.get("valor", 0) for s in saidas_db)
    return jsonify(
        {
            "caixa_atual": total_entradas - total_saidas,
            "entradas": total_entradas,
            "saidas": total_saidas,
        }
    )

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
