"""
Bar El Turista — Generador de voces Rioplatenses (Uruguay / Mateo)
Requisitos:
    pip install edge-tts

Uso (desde Y:\billar):
    python generate_voices.py

Genera archivos .mp3 livianos en public/audio/ usando la voz masculina
natural de Uruguay (es-UY-MateoNeural).
"""

import asyncio
import os
import edge_tts

VOICE = "es-UY-MateoNeural"  # Voz masculina natural de Uruguay (Montevideo)
# Alternativa Argentina (Buenos Aires): "es-AR-TomasNeural"

OUT_DIR = os.path.join("public", "audio")

CLIPS = {
    "tu_turno": "Tu turno.",
    "tira_rival": "Tira el rival.",
    "tira_daniel": "Tira Daniel.",
    "tira_beto": "Tira Beto.",
    "carambola": "Carambola.",
    "arrime": "Arrime. Tirá hacia la banda izquierda para volver cerca de la banda derecha.",
    "ganaste_arrime": "Ganaste el arrime. Elegí quién empieza.",
    "gano_arrime_rival": "Ganó el arrime el rival. Empieza el rival.",
    "ganaste_partida": "Partida terminada. ¡Ganaste!",
    "gano_partida_rival": "Partida terminada. Ganó el rival.",
    "para_vos": "para vos.",
    "para_rival": "para el rival.",
    "pts_1": "Un punto",
    "pts_2": "Dos puntos",
    "pts_3": "Tres puntos",
    "pts_4": "Cuatro puntos",
    "pts_5": "Cinco puntos",
    "pts_6": "Seis puntos",
    "pts_7": "Siete puntos",
    "pts_8": "Ocho puntos",
    "pts_9": "Nueve puntos",
    "pts_10": "Diez puntos",
    "pts_11": "Once puntos",
    "pts_12": "Doce puntos",
    "pts_13": "Trece puntos",
    "pts_14": "Catorce puntos",
    "pts_15": "Quince puntos",
    "pts_16": "Dieciséis puntos",
}

async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    print(f"Generando {len(CLIPS)} clips con {VOICE} en {OUT_DIR}...")
    for key, text in CLIPS.items():
        out_path = os.path.join(OUT_DIR, f"{key}.mp3")
        comm = edge_tts.Communicate(text, VOICE, rate="-2%", pitch="-4Hz")
        await comm.save(out_path)
        print(f"  OK: {out_path}  ({text})")
    print("\nListo! Ahora ejecutá deploy.bat para subir los audios.")

if __name__ == "__main__":
    asyncio.run(main())
