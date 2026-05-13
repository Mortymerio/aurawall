# 🌌 AuraWall
### *The Intelligent Multimonitor Wallpaper Engine for Windows*

AuraWall is a premium desktop customization engine designed for high-fidelity multi-monitor setups. Built with a custom GDI+ "Geo-Stitching" pipeline, it bypasses traditional Windows limitations to deliver seamless, high-resolution visual experiences across complex display geometries.

![AuraWall Interface Preview](https://raw.githubusercontent.com/user-attachments/assets/aurawall_preview_placeholder.png)

---

## ✨ Key Features

### 🖥️ High-Fidelity Geo-Stitching
Unlike standard wallpaper tools, AuraWall uses a native **GDI+ rendering engine** to "stitch" together a single, pixel-perfect canvas that aligns precisely with your physical monitors' coordinates and DPI scales. No more blurred or misaligned spans.

### 🔭 Deep Space & Earth Discovery
Integrated directly with world-class image repositories:
- **NASA Space:** Daily deep-space captures from the James Webb and Hubble telescopes.
- **Bing Daily:** Curated high-resolution landscapes from across the globe.
- **Unsplash & Wallhaven:** Access to millions of professional-grade photographs.
- **Random Arts:** Intelligent discovery engine for high-impact curated visuals.

### 📐 Specialized UltraWide Support
Built for panoramic enthusiasts. AuraWall can prioritize **21:9 and 32:9** aspect ratios per-monitor, ensuring your wide displays get the cinematic content they deserve without stretching or artifacts.

### 🧠 Session Intelligence
Track your visual journey with a built-in **Chronology** system. Reapply past favorites, mark "Vault" items, and monitor swap statistics in real-time.

### 🎨 Premium Glassmorphism UI
A state-of-the-art control center built with **React and Framer Motion**, featuring smooth transitions, micro-animations, and a sleek dark-mode aesthetic that feels at home on modern Windows.

---

## 🛠️ Technology Stack

- **Core:** Electron + TypeScript
- **Frontend:** React + Tailwind CSS
- **Animations:** Framer Motion
- **Graphics Engine:** Native PowerShell GDI+ Pipeline
- **State Management:** Electron Store
- **Persistence:** Local JSON + File System

---

## 🚀 Getting Started

### Prerequisites
- Windows 10 or 11
- PowerShell 5.1+ (Standard on Windows)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/aurawall.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

## 🛡️ Security & Privacy
AuraWall is designed with privacy in mind. All image processing happens locally on your machine. No personal data or browsing history is ever transmitted to external servers.

---

## 📜 License
MIT License. Feel free to use and contribute!

*Built with ❤️ for the Windows enthusiast community.*
