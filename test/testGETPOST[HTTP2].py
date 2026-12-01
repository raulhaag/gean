import tkinter as tk
from tkinter import scrolledtext, ttk
import httpx
import json
import base64
import socket

orig_getaddrinfo = socket.getaddrinfo


def patched_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    if family == socket.AF_INET6 or family == 0:
        family = socket.AF_INET
    return orig_getaddrinfo(host, port, family, type, proto, flags)


socket.getaddrinfo = patched_getaddrinfo


def encode(input_str):
    encoded_bytes = base64.b64encode(input_str.encode("utf-8"))
    encoded_string = encoded_bytes.decode("utf-8").replace("/", "_")
    return encoded_string


def send_request():
    url = url_entry.get().strip()
    method = method_var.get()
    use_http2 = http2_var.get()

    headers_raw = headers_text.get("1.0", tk.END).strip()
    headers = {}
    if headers_raw:
        for line in headers_raw.splitlines():
            if ": " in line:
                key, value = line.split(": ", 1)
                headers[key.strip()] = value.strip()

    body = body_text.get("1.0", tk.END).strip()

    try:
        with httpx.Client(http2=use_http2, timeout=30.0) as client:
            if method == "GET":
                response = client.get(url, headers=headers)
            elif method == "POST":
                response = client.post(url, headers=headers, content=body)
            elif method == "PGET":
                encoded_headers = encode(json.dumps(headers))
                proxy_url = (
                    "http://127.0.0.1:8080/get/"
                    + encode(url)
                    + "/"
                    + encoded_headers
                )
                response = client.get(proxy_url)
            elif method == "PPOST":
                encoded_headers = encode(json.dumps(headers))
                proxy_url = (
                    "http://127.0.0.1:8080/post/"
                    + encode(url)
                    + "/"
                    + encoded_headers
                    + "/"
                    + encode(body)
                )
                response = client.get(proxy_url)

        response_text.delete("1.0", tk.END)
        response_text.insert(tk.END, f"Protocol: {response.http_version}\n")
        response_text.insert(tk.END, f"Status Code: {response.status_code}\n\n")
        response_text.insert(
            tk.END, f"Request Headers:\n{dict(response.request.headers)}\n\n"
        )
        response_text.insert(
            tk.END, f"Response Headers:\n{dict(response.headers)}\n\n"
        )
        response_text.insert(tk.END, f"Response Body:\n{response.text}")
    except Exception as e:
        response_text.delete("1.0", tk.END)
        response_text.insert(tk.END, f"Error: {str(e)}")


# Configuración de la ventana principal
root = tk.Tk()
root.title("HTTP / HTTP2 Tester")

root.grid_columnconfigure(0, weight=1)
root.grid_rowconfigure(1, weight=1)
root.grid_rowconfigure(3, weight=1)
root.grid_rowconfigure(5, weight=1)

# Contenedor para URL, método, HTTP/2 y botón de envío
frame = tk.Frame(root)
frame.grid(row=0, column=0, padx=10, pady=10, sticky="ew")
frame.grid_columnconfigure(1, weight=1)

tk.Label(frame, text="URL:").grid(row=0, column=0, padx=5, pady=5, sticky="w")
url_entry = tk.Entry(frame)
url_entry.grid(row=0, column=1, padx=5, pady=5, sticky="ew")

method_var = tk.StringVar(value="GET")
method_menu = ttk.Combobox(
    frame,
    textvariable=method_var,
    values=["GET", "POST", "PGET", "PPOST"],
    state="readonly",
    width=8,
)
method_menu.grid(row=0, column=2, padx=5, pady=5)

http2_var = tk.BooleanVar(value=True)
http2_checkbox = tk.Checkbutton(frame, text="HTTP/2", variable=http2_var)
http2_checkbox.grid(row=0, column=3, padx=5, pady=5)

send_button = tk.Button(frame, text="Send Request", command=send_request)
send_button.grid(row=0, column=4, padx=5, pady=5)

# Campo para ingresar los headers
tk.Label(root, text="Headers (key: value):").grid(
    row=1, column=0, sticky="w", padx=10, pady=5
)
headers_text = scrolledtext.ScrolledText(root, height=10)
headers_text.grid(row=2, column=0, padx=10, pady=5, sticky="nsew")

# Campo para ingresar el cuerpo (solo en POST)
tk.Label(root, text="Body (POST only):").grid(
    row=3, column=0, sticky="w", padx=10, pady=5
)
body_text = scrolledtext.ScrolledText(root, height=5)
body_text.grid(row=4, column=0, padx=10, pady=5, sticky="nsew")

# Área para mostrar la respuesta
tk.Label(root, text="Response:").grid(
    row=5, column=0, sticky="w", padx=10, pady=5
)
response_text = scrolledtext.ScrolledText(root, height=15)
response_text.grid(row=6, column=0, padx=10, pady=5, sticky="nsew")

root.mainloop()