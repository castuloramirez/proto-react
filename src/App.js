import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

export default function App() {
  const [inputMode, setInputMode] = useState("BASE64"); // BASE64 | HEX
  const [payload, setPayload] = useState("");
  const [types, setTypes] = useState([]);
  const [type, setType] = useState("");
  const [mode, setMode] = useState("AUTO");
  const [format, setFormat] = useState("JSON");
  const [out, setOut] = useState("Enter decoded message (JSON)");

  const [leftStatus, setLeftStatus] = useState("");
  const [centerStatus, setCenterStatus] = useState("");
  const [rightStatus, setRightStatus] = useState("");

  const placeholder = useMemo(() => {
    return inputMode === "BASE64"
        ? "Enter encoded message (Base64)"
        : "Enter encoded message (Hex) e.g. 0A0BFF...";
  }, [inputMode]);

  useEffect(() => {
    (async () => {
      try {
        setCenterStatus("Loading message types...");
        const res = await fetch("/api/types");
        const data = await res.json();
        setTypes(data);
        setType(data?.[0] ?? "");
        setCenterStatus(`Loaded ${data.length} message types.`);
      } catch (e) {
        setCenterStatus("Failed to load message types: " + String(e));
      }
    })();
  }, []);

  function normalizeInput() {
    setPayload((payload || "").replace(/\s+/g, "").trim());
    setLeftStatus("Normalized input (removed whitespace).");
  }

  function clearAll() {
    setPayload("");
    setOut("Enter decoded message (JSON)");
    setLeftStatus("");
    setCenterStatus("");
    setRightStatus("");
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      setPayload(text || "");
      setLeftStatus("Pasted from clipboard.");
    } catch (e) {
      setLeftStatus("Clipboard paste not available: " + String(e));
    }
  }

  async function validateJSON() {
    try {
    alert("JUJAUAJAU")
      setOut("JUJAUAJAU")
      const res = await fetch("/api/validateJson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ out }),
      });

      const data = await res.json();
    } catch (e) {

    }
  }
  async function copyOut() {
    try {
      await navigator.clipboard.writeText(out || "");
      setRightStatus("Copied output to clipboard.");
    } catch (e) {
      setRightStatus("Copy failed: " + String(e));
    }
  }

  function hexToBase64(hex) {
    const clean = (hex || "").replace(/[^0-9a-fA-F]/g, "");
    if (clean.length % 2 !== 0) throw new Error("Hex length must be even");

    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
    }

    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
  }

  async function decode() {
    setCenterStatus("");
    setRightStatus("");

    const trimmed = (payload || "").trim();
    if (!trimmed) {
      setLeftStatus("Payload is empty.");
      return;
    }

    let base64ToSend = trimmed;

    if (inputMode === "HEX") {
      try {
        base64ToSend = hexToBase64(trimmed);
        setLeftStatus("Converted HEX → Base64.");
      } catch (e) {
        setLeftStatus("Invalid HEX: " + e.message);
        return;
      }
    } else {
      base64ToSend = base64ToSend.replace(/\s+/g, "");
    }

    setOut("Decoding...");

    try {
      const res = await fetch("/api/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, base64: base64ToSend, mode, format }),
      });

      const data = await res.json();

      if (!res.ok) {
        setOut("");
        setRightStatus(data?.message ? data.message : "HTTP " + res.status);
        return;
      }

      setOut(data.decoded ?? JSON.stringify(data, null, 2));
      setCenterStatus(`Mode used: ${data.modeUsed} | Bytes: ${data.messageByteLength}`);
    } catch (e) {
      setOut("");
      setRightStatus("Error: " + String(e));
    }
  }

  return (
      <div>
        <div className="topbar">
          <div className="brand">
            <div className="logo">☁</div>
            <div>Protobufpal (Local)</div>
          </div>
          <div className="nav">
            <a href="#about">About</a>
            <a href="#howto">How To</a>
          </div>
        </div>

        <div className="wrap">
          <div className="grid">
            {/* LEFT */}
            <div className="panel">
              <div className="title">
                <span>Encoded Message</span>
                <div className="tabs">
                  <div
                      className={`tab ${inputMode === "BASE64" ? "active" : ""}`}
                      onClick={() => setInputMode("BASE64")}
                  >
                    Base64
                  </div>
                  <div
                      className={`tab ${inputMode === "HEX" ? "active" : ""}`}
                      onClick={() => setInputMode("HEX")}
                  >
                    Hex
                  </div>
                </div>
              </div>
              <div className="body">
              <textarea
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  placeholder={placeholder}
              />
                <div className="status">{leftStatus}</div>
              </div>
            </div>

            {/* CENTER */}
            <div className="panel">
              <div className="title">Controls</div>
              <div className="body centerCard">
                <label>Message type</label>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  {types.map((t) => (
                      <option key={t} value={t}>{t}</option>
                  ))}
                </select>

                <div className="hint">
                  This tool uses a pre-generated <code>all.desc</code> (FileDescriptorSet). It does not compile .proto in the browser.
                </div>

                <div className="row2">
                  <div>
                    <label>Decode mode</label>
                    <select value={mode} onChange={(e) => setMode(e.target.value)}>
                      <option value="AUTO">AUTO</option>
                      <option value="RAW">RAW</option>
                      <option value="GRPC">GRPC</option>
                      <option value="DELIMITED_VARINT">DELIMITED_VARINT</option>
                    </select>
                  </div>
                  <div>
                    <label>Output</label>
                    <select value={format} onChange={(e) => setFormat(e.target.value)}>
                      <option value="JSON">JSON</option>
                      <option value="TEXT">TEXT</option>
                    </select>
                  </div>
                </div>

                <div className="btnRow">
                  <button className="btnPrimary" onClick={decode}>Decode</button>
                  <button className="btnSecondary" onClick={copyOut}>Copy Output</button>

                  <button className="btnSecondary" onClick={clearAll}>Clear</button>
                  <button className="btnSecondary" onClick={pasteFromClipboard}>Paste</button>

                  <button className="btnSecondary" onClick={normalizeInput}>
                    Normalize input (strip spaces/newlines)
                  </button>
                  <button className="btnSecondary" onClick={validateJSON}>Validate JSON</button>
                </div>

                <div className="status">{centerStatus}</div>
              </div>
            </div>

            {/* RIGHT */}
            <div className="panel">
              <div className="title">Decoded Message</div>
              <div className="body">
                <pre id="out">{out}</pre>
                <div className="status">{rightStatus}</div>
              </div>
            </div>
          </div>

          <div className="panel bottom" id="about">
            <div className="title">About</div>
            <div className="body">
              <div style={{ fontSize: 13, color: "#3b4b63", lineHeight: 1.5 }}>
                Local protobuf decoder using <b>DynamicMessage</b> + a pre-built descriptor set (<code>all.desc</code>).<br />
                Tip: If RAW fails, try <b>GRPC</b> (5-byte framing) or <b>DELIMITED_VARINT</b> (varint length prefix).
              </div>
            </div>
          </div>

          <div className="panel bottom" id="howto">
            <div className="title">How To</div>
            <div className="body">
              <div style={{ fontSize: 13, color: "#3b4b63", lineHeight: 1.5 }}>
                Generate the descriptor set with:<br />
                <code>protoc --include_imports --descriptor_set_out=all.desc -I path/to/protos path/to/protos/*.proto</code><br />
                Place it at <code>src/main/resources/protos/all.desc</code> or run with <code>--desc</code>.
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}
