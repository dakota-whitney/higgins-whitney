from flask import Flask, render_template
from werkzeug.middleware.proxy_fix import ProxyFix

app = Flask(__name__, static_folder="public", static_url_path="/")
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)

@app.route("/")
def home():
    return render_template("home.html")

@app.route("/story")
def story():
    return render_template("story.html")

@app.route("/gallery")
def gallery():
    return render_template("gallery.html")