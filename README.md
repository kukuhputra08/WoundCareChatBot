# 🩹 WounderTreatment: AI-Powered Wound Care Assistant

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.68-009688?style=flat&logo=fastapi&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.x-FF6F00?style=flat&logo=tensorflow&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/Status-Live-success)

**WounderTreatment** adalah sistem asisten digital cerdas yang menggabungkan **Computer Vision (Deep Learning)** dan **Expert System (Rule-Based)** untuk melakukan skrining awal jenis luka dan memberikan rekomendasi pertolongan pertama yang relevan.

Aplikasi ini dikembangkan sebagai sarana edukasi dan triase awal, membantu pengguna mengenali kondisi luka (seperti memar, lecet, luka bakar, dll) dan menentukan apakah luka tersebut bisa dirawat mandiri atau memerlukan penanganan medis segera.

🔗 **Live Demo:** [Klik di sini untuk mencoba aplikasi](https://kukuhputra08-woundtreatment.hf.space) *(Ganti dengan link HF kamu)*

---

## ✨ Fitur Utama

* 🤖 **AI Image Classification:** Menggunakan model **EfficientNetB1** untuk mendeteksi 10 jenis kondisi kulit/luka secara otomatis.
* 🧠 **Rule-Based Expert System:** Sistem pakar yang memberikan rekomendasi perawatan spesifik berdasarkan prediksi AI + jawaban kuesioner pengguna (ukuran luka, durasi, gejala penyerta, komorbid).
* 💬 **Interactive Chatbot:** Antarmuka percakapan yang ramah pengguna untuk mengumpulkan informasi medis tambahan.
* ⚡ **Real-time Inference:** Dibangun di atas **FastAPI** untuk performa backend yang cepat dan ringan.
* 🐳 **Containerized:** Siap deploy di mana saja menggunakan **Docker**.

---

## 🔬 Kemampuan Deteksi AI

Model dilatih untuk mengenali kelas-kelas berikut:
1.  **Abrasions** (Luka Lecet)
2.  **Bruises** (Memar)
3.  **Burns** (Luka Bakar)
4.  **Cut** (Luka Sayat)
5.  **Laceration** (Luka Robek)
6.  **Venous Wounds** (Luka Vena)
7.  **Pressure Wounds** (Luka Tekan/Dekubitus)
8.  **Surgical Wounds** (Luka Operasi)
9.  **Diabetic Wounds** (Luka Diabetes)
10. **Normal** (Kulit Sehat)

Tetapi ChatBot kami hanya 7 model kelas yang kami gunakan.

> **Catatan:** Untuk luka berisiko tinggi (Diabetes, Pressure, Surgical, Venous), sistem secara otomatis menyarankan rujukan medis (Auto-Referral).

---

## 🛠️ Tech Stack

* **Backend:** Python, FastAPI, Uvicorn
* **AI/ML:** TensorFlow (Keras), EfficientNetB1, NumPy, Pillow
* **Frontend:** HTML5, CSS3 (Custom Styling), Vanilla JavaScript
* **Deployment:** Docker, Hugging Face Spaces

---

