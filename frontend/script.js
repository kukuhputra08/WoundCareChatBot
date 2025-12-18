/* ================== KONFIG ================== */
const API_URL = "http://127.0.0.1:8000/predict";          // endpoint deteksi gambar
const RECOMMEND_URL = "http://127.0.0.1:8000/recommend";  // endpoint rule engine
const QUESTION_URLS = ["../data/chat_questions.json", "/data/chat_questions.json"];

document.getElementById("apiUrlText").textContent = API_URL;
document.getElementById("recUrlText").textContent = RECOMMEND_URL;

/* ================== DOM REF ================== */
const chat = document.getElementById("chat");
const typing = document.getElementById("typing");

const nameRow = document.getElementById("nameRow");
const ageRow = document.getElementById("ageRow");
const uploadRow = document.getElementById("uploadRow");
const qRow = document.getElementById("qRow");
const loadingRow = document.getElementById("loadingRow");

const nameInput = document.getElementById("nameInput");
const ageInput = document.getElementById("ageInput");
const fileInput = document.getElementById("fileInput");
const nameBtn = document.getElementById("nameBtn");
const ageBtn = document.getElementById("ageBtn");
const uploadBtn = document.getElementById("uploadBtn");
const qUrlText = document.getElementById("qUrlText");

/* ================== HELPER CHAT ================== */
function showTyping() {
    typing.classList.remove("hidden");
    chat.scrollTop = chat.scrollHeight;
}

function hideTyping() {
    typing.classList.add("hidden");
}

function bot(msg, html = false) {
    const b = document.createElement("div");
    b.className = "bub bot";
    if (html) b.innerHTML = msg;
    else b.textContent = msg;
    chat.appendChild(b);
    chat.scrollTop = chat.scrollHeight;
}

function user(msg) {
    const u = document.createElement("div");
    u.className = "bub user";
    u.textContent = msg;
    chat.appendChild(u);
    chat.scrollTop = chat.scrollHeight;
}

function show(el) {
    el.classList.remove("hidden");
}

function hide(el) {
    el.classList.add("hidden");
}

function toDataUrlMaybe(b64) {
    if (!b64) return null;
    let s = String(b64).trim();
    if (s.startsWith("b'") && s.endsWith("'")) s = s.slice(2, -1);
    if (s.startsWith('b"') && s.endsWith('"')) s = s.slice(2, -1);
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) s = s.slice(1, -1);
    if (!s.startsWith("data:image/")) s = "data:image/png;base64," + s;
    return s;
}

/* ================== STATE ================== */
let QUESTIONS = [];

const state = {
    name: "",
    age: null,
    predicted: null,   // { label, confidence_raw, confidence_pct, image_640 }
    answers: {}        // by question id
};

const AUTO_REFER = [
    "Diabetic Wounds",
    "Pressure Wounds",
    "Surgical Wounds",
    "Venous Wounds"
];

/* ====== INTERPOLASI PLACEHOLDER UNTUK TEKS PERTANYAAN ====== */
function getAnswerString(id) {
    const v = state.answers[id];
    if (Array.isArray(v)) return v.length ? v.join(", ") : "Tidak ada";
    if (v === undefined || v === null || v === "") return "Tidak ada";
    return String(v);
}

function interpolate(template) {
    const map = {
        predicted_label: state.predicted?.label || "-",
        riwayat_penyakit: getAnswerString("riwayat_penyakit"),
        ukuran_luka: getAnswerString("ukuran_luka"),
        gejala_tambahan: getAnswerString("gejala_tambahan"),
        durasi: getAnswerString("durasi"),
        name: state.name,
        age: state.age
    };
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => (k in map ? map[k] : `{${k}}`));
}

/* ================== LOAD PERTANYAAN ================== */
async function loadQuestionsOnce() {
    if (QUESTIONS.length) return;
    let lastErr = null;
    for (const url of QUESTION_URLS) {
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error("HTTP " + res.status);
            QUESTIONS = await res.json();
            qUrlText.textContent = url;
            console.log("Pertanyaan dimuat:", url, QUESTIONS.length);
            return;
        } catch (e) {
            lastErr = e;
        }
    }
    console.error("Gagal memuat chat_questions.json:", lastErr);
    bot("⚠️ Gagal memuat pertanyaan dari server. Pastikan file chat_questions.json dapat diakses.");
}

/* ================== RENDER QUESTION FLOW ================== */
function renderQuestion(qid) {
    const q = QUESTIONS.find(x => x.id === qid);
    if (!q) {
        console.warn("Question not found:", qid);
        return;
    }

    hide(uploadRow);
    hide(loadingRow);
    show(qRow);
    qRow.innerHTML = "";

    const text = interpolate(q.text);
    bot(text);

    const section = document.createElement("div");
    section.className = "section";

    // tipe info hanya menampilkan teks & tombol lanjut
    if (q.type === "info") {
        const btn = document.createElement("button");
        btn.textContent = "Lanjut";
        btn.onclick = () => renderQuestion(q.next);
        section.appendChild(btn);
        qRow.appendChild(section);
        return;
    }

    // single_choice
    if (q.type === "single_choice") {
        const title = document.createElement("div");
        title.className = "section-title";
        title.textContent = "Pilih salah satu:";
        section.appendChild(title);

        q.options.forEach(opt => {
            const b = document.createElement("button");
            b.className = "opt";
            b.textContent = opt;
            b.onclick = () => handleSingleChoice(q, opt);
            section.appendChild(b);
        });
    }

    // multi_choice / multi_choice_with_other
    if (q.type === "multi_choice" || q.type === "multi_choice_with_other") {
        const title = document.createElement("div");
        title.className = "section-title";
        title.textContent = q.required ? "Pilih satu atau lebih kondisi yang sesuai:" : "Pilih jika ada kondisi yang sesuai:";
        section.appendChild(title);

        q.options.forEach(opt => {
            const label = document.createElement("label");
            label.className = "opt";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.value = opt;
            label.appendChild(cb);
            label.appendChild(document.createTextNode(opt));
            section.appendChild(label);
        });

        let otherInput = null;
        if (q.type === "multi_choice_with_other") {
            otherInput = document.createElement("input");
            otherInput.type = "text";
            otherInput.placeholder = q.other_placeholder || "Lainnya (opsional)";
            otherInput.style.marginTop = "8px";
            otherInput.style.width = "100%";
            section.appendChild(otherInput);
        }

        const btn = document.createElement("button");
        btn.textContent = "Kirim";
        btn.onclick = () => {
            const chosen = [...section.querySelectorAll('input[type="checkbox"]:checked')]
                .map(x => x.value);
            if (otherInput && otherInput.value.trim()) {
                chosen.push(otherInput.value.trim());
            }
            if (q.required && chosen.length === 0) {
                alert("Pilih minimal satu opsi.");
                return;
            }
            user(chosen.length ? chosen.join(", ") : "Tidak ada");
            state.answers[q.id] = chosen;
            if (q.next === "confirm_info") {
                return renderQuestion("confirm_info");
            }
            renderQuestion(q.next);
        };
        section.appendChild(btn);
    }

    qRow.appendChild(section);
}

function handleSingleChoice(q, answer) {
    user(answer);
    state.answers[q.id] = answer;

    // 1) khusus confirm_help (Ya/Tidak mau dibantu)
    if (q.id === "confirm_help") {
        if (answer === "Ya") {
            const nextId = q.next_if_yes || "form_intro";
            renderQuestion(nextId);
        } else {
            const nextId = q.next_if_no || null;
            bot("Baik, kalau nanti butuh bantuan lagi silakan unggah gambar baru atau mulai ulang percakapan.");
            if (nextId && nextId !== "end") {
                renderQuestion(nextId);
            } else {
                hide(qRow);
                show(uploadRow);
            }
        }
        return;
    }

    // 2) khusus confirm_info → panggil /recommend
    if (q.id === "confirm_info") {
        if (answer.startsWith("Ya")) {
            callRecommend();
        } else {
            bot("Baik, kita perbarui datanya ya. Silakan isi ulang mulai dari riwayat penyakit.");
            renderQuestion("riwayat_penyakit");
        }
        return;
    }

    // 3) pertanyaan single_choice biasa
    if (q.next) {
        renderQuestion(q.next);
    }
}

/* ================== MEMBUAT RINGKASAN + MINTA REKOMENDASI ================== */
async function callRecommend() {
    hide(qRow);
    bot("Sebentar ya, saya sedang membuat rekomendasi perawatan berdasarkan kondisimu...");
    showTyping();

    const payload = {
        predicted_label: state.predicted?.label || "",
        confidence: (state.predicted?.confidence_raw ?? 0),
        answers: {
            riwayat_penyakit: state.answers["riwayat_penyakit"] || [],
            ukuran_luka: state.answers["ukuran_luka"] || "",
            gejala_tambahan: state.answers["gejala_tambahan"] || [],
            durasi: state.answers["durasi"] || ""
        }
    };

    console.log("Payload /recommend:", payload);

    try {
        const res = await fetch(RECOMMEND_URL, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error("HTTP " + res.status + " " + errText);
        }
        const data = await res.json();
        console.log("Response /recommend:", data);

        const recHtml = `
          <div class="tag-pill">
            <span>📌 Tingkat urgensi:</span>
            <strong>${data.triage_level || "-"}</strong>
          </div>
          <br/>
          <div><strong>📝 Rekomendasi perawatan:</strong><br/>
            ${(data.recommendations && data.recommendations.length)
            ? data.recommendations.map(r => "• " + r).join("<br/>")
            : "Belum ada rekomendasi spesifik."}
          </div>
          <br/>
          <div><strong>💊 Obat tanpa resep yang boleh dipertimbangkan:</strong><br/>
            ${(data.otc && data.otc.length)
            ? data.otc.map(o => "• " + o).join("<br/>")
            : "Tidak ada atau sesuai anjuran tenaga kesehatan."}
          </div>
          <br/>
          <div><strong>⚠️ Hal yang perlu diwaspadai:</strong><br/>
            ${(data.warnings && data.warnings.length)
            ? data.warnings.map(w => "• " + w).join("<br/>")
            : "Tidak ada peringatan khusus selain memantau gejala."}
          </div>
          ${data.info && data.info.length ? `
          <br/>
          <div><strong>ℹ Penjelasan tambahan:</strong><br/>
            ${data.info.map(i => "• " + i).join("<br/>")}
          </div>` : ""}
        `;
        bot(recHtml, true);
        show(uploadRow);
    } catch (e) {
        console.error("Error /recommend:", e);
        bot("Maaf, terjadi kesalahan saat membuat rekomendasi. Coba lagi beberapa saat atau periksa server backend.");
        show(uploadRow);
    } finally {
        hideTyping();
    }
}

// ====== AUTO REFER TANPA PERTANYAAN LANJUTAN ======
async function callRecommendAuto() {
    bot("Karena jenis luka yang terdeteksi termasuk kategori risiko tinggi, saya akan langsung memberikan rekomendasi perawatan awal dan menyarankan konsultasi ke tenaga medis.");

    showTyping();

    const payload = {
        predicted_label: state.predicted?.label || "",
        confidence: state.predicted?.confidence_raw ?? 0,
        answers: {
            riwayat_penyakit: [],
            ukuran_luka: "",
            gejala_tambahan: [],
            durasi: ""
        }
    };

    console.log("Payload /recommend (auto):", payload);

    try {
        const res = await fetch(RECOMMEND_URL, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error("HTTP " + res.status + " " + errText);
        }
        const data = await res.json();
        console.log("Response /recommend (auto):", data);

        const recHtml = `
          <div class="tag-pill">
            <span>📌 Tingkat urgensi:</span>
            <strong>${data.triage_level || "-"}</strong>
          </div>
          <br/>
          <div><strong>🩺 Kategori luka:</strong> ${data.predicted_label || state.predicted?.label || "-"}</div>
          <br/>
          <div><strong>📝 Rekomendasi utama:</strong><br/>
            ${(data.recommendations && data.recommendations.length)
            ? data.recommendations.map(r => "• " + r).join("<br/>")
            : "Jenis luka ini sebaiknya diperiksakan langsung oleh tenaga medis."}
          </div>
          <br/>
          <div><strong>⚠️ Hal yang perlu diwaspadai:</strong><br/>
            ${(data.warnings && data.warnings.length)
            ? data.warnings.map(w => "• " + w).join("<br/>")
            : "Jika muncul nyeri hebat, demam, keluar bau tidak sedap, atau luka tampak memburuk, segera ke fasilitas kesehatan / IGD."}
          </div>
        `;
        bot(recHtml, true);
        show(uploadRow);
    } catch (err) {
        console.error("Error /recommend (auto):", err);
        bot("Maaf, terjadi kesalahan saat mengambil rekomendasi. Coba lagi beberapa saat kemudian.");
        show(uploadRow);
    } finally {
        hideTyping();
    }
}

/* ================== FLOW AWAL (NAMA, USIA, UPLOAD) ================== */
function start() {
    bot("Halo! Saya WounderTreatment Broooo?");
    show(nameRow);
    nameInput.focus();
}
start();

nameBtn.onclick = () => {
    const v = (nameInput.value || "").trim();
    if (!v) {
        alert("Nama tidak boleh kosong.");
        return;
    }
    if (v.length > 60) {
        alert("Nama terlalu panjang.");
        return;
    }
    user(v);
    hide(nameRow);
    state.name = v;
    bot(`Halo, ${v}! Usiamu berapa?`);
    show(ageRow);
    ageInput.focus();
};

ageBtn.onclick = () => {
    const n = Number(ageInput.value);
    if (!Number.isFinite(n) || n < 0 || n > 120) {
        alert("Usia tidak valid.");
        return;
    }
    user(String(n));
    hide(ageRow);
    state.age = n;
    bot("Silakan unggah foto luka (JPG/PNG, maks 5MB), lalu klik <b>Analisis Gambar</b>.");
    show(uploadRow);
};

uploadBtn.onclick = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
        alert("Pilih file gambar dulu.");
        return;
    }
    if (!/^image\/(png|jpe?g)$/i.test(file.type)) {
        alert("Format gambar harus JPG atau PNG.");
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran gambar maksimal 5MB.");
        return;
    }

    user(`Mengunggah: ${file.name}`);
    hide(uploadRow);
    show(loadingRow);
    uploadBtn.disabled = true;
    showTyping();

    const fd = new FormData();
    fd.append("file", file);

    try {
        const res = await fetch(API_URL, {method: "POST", body: fd});
        if (!res.ok) {
            const errText = await res.text();
            throw new Error("HTTP " + res.status + " " + errText);
        }
        const data = await res.json();
        console.log("Response /predict:", data);

        const confRaw = data.confidence ?? 0;
        const confPct = Math.round(confRaw * 100);
        const imgSrc = toDataUrlMaybe(data.image_640);

        state.predicted = {
            label: data.predicted_label ?? "-",
            confidence_raw: confRaw,
            confidence_pct: confPct,
            image_640: imgSrc
        };

        const html = `
          <div><strong>Prediksi luka:</strong> ${state.predicted.label}</div>
          <div><strong>Confidence model:</strong> ${Number.isFinite(confPct) ? confPct + "%" : "-"}</div>
          ${imgSrc ? `<img class="preview" src="${imgSrc}" alt="Preview hasil normalisasi" />` : ""}
        `;
        bot(html, true);

        hide(loadingRow);
        uploadBtn.disabled = false;
        hideTyping();

        // ====== CEK AUTO REFER DI SINI ======
        if (AUTO_REFER.includes(state.predicted.label)) {
            bot("Jenis luka yang terdeteksi termasuk kategori yang biasanya membutuhkan pemeriksaan tenaga medis.");
            await callRecommendAuto();
            return;
        }

        // kalau bukan auto refer → lanjut flow pertanyaan
        await loadQuestionsOnce();
        renderQuestion("confirm_help");

    } catch (e) {
        console.error("Error /predict:", e);
        hide(loadingRow);
        uploadBtn.disabled = false;
        hideTyping();
        bot("Maaf, terjadi kesalahan saat menganalisis gambar. Pastikan server backend sudah berjalan dan coba lagi.");
        show(uploadRow);
    }
};
