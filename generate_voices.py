import asyncio
import os
import edge_tts

OUT_DIR = os.path.join("public", "audio")
os.makedirs(OUT_DIR, exist_ok=True)

# Voices
MATEO = "es-UY-MateoNeural"         # Announcer, Parroquianos, Drunk outside, Boys
TOMAS = "es-AR-TomasNeural"         # Radio Spica sports-caster & Parroquianos
ALVARO = "es-ES-AlvaroNeural"       # Manolo (el mozo gaita)
VALENTINA = "es-UY-ValentinaNeural" # Clientas (Uruguay)
ELENA = "es-AR-ElenaNeural"         # Clientas (Argentina)

# (filename_without_ext, text, voice, rate, pitch)
CLIPS = [
    # --- 1. Original Game Announcer (Mateo - Uruguay) ---
    ("tu_turno", "Tu turno.", MATEO, "+0%", "+0Hz"),
    ("tira_daniel", "Tira Daniel.", MATEO, "+0%", "+0Hz"),
    ("tira_beto", "Tira Beto.", MATEO, "+0%", "+0Hz"),
    ("tira_rival", "Tira el rival.", MATEO, "+0%", "+0Hz"),
    ("carambola", "¡Carambola!", MATEO, "+0%", "+0Hz"),
    ("para_vos", "para vos.", MATEO, "+0%", "+0Hz"),
    ("para_rival", "para el rival.", MATEO, "+0%", "+0Hz"),
    ("arrime", "Arrime. Tirá hacia la banda izquierda para volver cerca de la banda derecha.", MATEO, "+0%", "+0Hz"),
    ("ganaste_arrime", "Ganaste el arrime. Elegí quién empieza.", MATEO, "+0%", "+0Hz"),
    ("gano_arrime_rival", "Ganó el arrime el rival.", MATEO, "+0%", "+0Hz"),
    ("ganaste_partida", "¡Partida terminada! ¡Ganaste!", MATEO, "+0%", "+0Hz"),
    ("gano_partida_rival", "Partida terminada. Ganó el rival.", MATEO, "+0%", "+0Hz"),

    # Points 1..16 (Mateo)
    ("pts_1", "Un punto", MATEO, "+0%", "+0Hz"),
    ("pts_2", "Dos puntos", MATEO, "+0%", "+0Hz"),
    ("pts_3", "Tres puntos", MATEO, "+0%", "+0Hz"),
    ("pts_4", "Cuatro puntos", MATEO, "+0%", "+0Hz"),
    ("pts_5", "Cinco puntos", MATEO, "+0%", "+0Hz"),
    ("pts_6", "Seis puntos", MATEO, "+0%", "+0Hz"),
    ("pts_7", "Siete puntos", MATEO, "+0%", "+0Hz"),
    ("pts_8", "Ocho puntos", MATEO, "+0%", "+0Hz"),
    ("pts_9", "Nueve puntos", MATEO, "+0%", "+0Hz"),
    ("pts_10", "Diez puntos", MATEO, "+0%", "+0Hz"),
    ("pts_11", "Once puntos", MATEO, "+0%", "+0Hz"),
    ("pts_12", "Doce puntos", MATEO, "+0%", "+0Hz"),
    ("pts_13", "Trece puntos", MATEO, "+0%", "+0Hz"),
    ("pts_14", "Catorce puntos", MATEO, "+0%", "+0Hz"),
    ("pts_15", "Quince puntos", MATEO, "+0%", "+0Hz"),
    ("pts_16", "Dieciséis puntos", MATEO, "+0%", "+0Hz"),

    # --- 2. Manolo el Mozo (Álvaro - Spain / El Gaita) ---
    ("mozo_capu_fondo", "¡Marche un capuchino para la mesa del fondo!", ALVARO, "+2%", "-2Hz"),
    ("mozo_capu", "¡Marche un capuchino!", ALVARO, "+2%", "-2Hz"),
    ("mozo_cortado_biz", "¡Marche un cortado con bizcochos!", ALVARO, "+2%", "-2Hz"),
    ("mozo_cortado", "¡Marche un cortado!", ALVARO, "+2%", "-2Hz"),
    ("mozo_panaderia", "Bizcochos en la panadería de al lado, fresquitos. Los elige y paga usted.", ALVARO, "+0%", "-2Hz"),
    ("mozo_orden_toto", "¡Toto! ¡Marche el pedido para la mesa de billar!", ALVARO, "+2%", "-2Hz"),
    ("mozo_orden_julio", "¡Julio! ¡Marche el pedido para la mesa de billar!", ALVARO, "+2%", "-2Hz"),
    ("mozo_vuelta_toto", "¡Toto! ¡Manda la vuelta el campeón! ¡Sirva para todo el bar!", ALVARO, "+4%", "-2Hz"),
    ("mozo_vuelta_julio", "¡Julio! ¡Manda la vuelta el campeón! ¡Sirva para todo el bar!", ALVARO, "+4%", "-2Hz"),
    ("mozo_tip_bad_1", "¿Y el propinero? ¡Che, tiene un cocodrilo en el bolsillo!", ALVARO, "+0%", "-2Hz"),
    ("mozo_tip_bad_2", "¡Rompé la chanchita, campeón, que el mozo también labura!", ALVARO, "+0%", "-2Hz"),
    ("mozo_tip_bad_3", "Con esa propina no me compro ni un alfajor...", ALVARO, "-2%", "-2Hz"),
    ("mozo_tip_good_1", "¡Así da gusto, campeón! ¡Un señor de los de antes!", ALVARO, "+2%", "+0Hz"),
    ("mozo_tip_good_2", "¡Gracias maestro! ¡Que le salga la carambola!", ALVARO, "+2%", "+0Hz"),
    ("mozo_tip_good_3", "¡Qué grande! ¡Hoy sí que se rompió la chanchita!", ALVARO, "+2%", "+0Hz"),

    # --- 3. Radio Spica Fútbol (Tomás - Argentina, energetic sports-caster) ---
    ("spica_gol_penarol", "¡Gooooooooool! ¡Gooooool de Peñarol! ¡Lo grita toda la Ámsterdam!", TOMAS, "+10%", "+4Hz"),
    ("spica_gol_uruguay", "¡Gooooooooool! ¡Gooooool de Uruguay! ¡Arriba la Celeste en el Centenario!", TOMAS, "+10%", "+4Hz"),
    ("spica_penarol_1", "Ataca Peñarol por la derecha, cruza la mitad de la cancha...", TOMAS, "+14%", "+2Hz"),
    ("spica_penarol_2", "Tiro de esquina para el aurinegro en el Estadio Centenario...", TOMAS, "+14%", "+2Hz"),
    ("spica_penarol_3", "Saque de arco para el carbonero, sigue ganando Peñarol...", TOMAS, "+14%", "+2Hz"),
    ("spica_uruguay_1", "¡Sale Uruguay desde el fondo con la Celeste!", TOMAS, "+14%", "+2Hz"),
    ("spica_uruguay_2", "Estadio Centenario repleto para ver a la Celeste...", TOMAS, "+12%", "+2Hz"),
    ("spica_brasil", "Partidazo en el Centenario, Uruguay frente a Brasil...", TOMAS, "+12%", "+2Hz"),
    ("spica_argentina", "Clásico del Río de la Plata, Uruguay y Argentina...", TOMAS, "+12%", "+2Hz"),
    ("spica_atajada", "¡Atajada monumental del arquero celeste ante Argentina!", TOMAS, "+14%", "+3Hz"),

    # --- 4. Parroquianos at the Bar (Mateo & Tomás - Uruguay / Argentina) ---
    ("bar_m_1", "Está lindo para la playa hoy.", MATEO, "+0%", "-2Hz"),
    ("bar_m_2", "Vamos a caminar por la rambla.", TOMAS, "+0%", "-2Hz"),
    ("bar_m_3", "Qué belleza Piriápolis.", MATEO, "+0%", "-2Hz"),
    ("bar_m_4", "Che, qué cara está la temporada, pero linda.", TOMAS, "+0%", "-2Hz"),
    ("bar_m_5", "¿Vamos al casino esta noche a la ruleta?", MATEO, "+0%", "-2Hz"),
    ("bar_m_6", "¡Che, vamos a jugar un truco!", TOMAS, "+2%", "-2Hz"),
    ("bar_m_7", "¿No hay conga hoy?", MATEO, "+0%", "-2Hz"),
    ("bar_m_8", "Hoy pasé por el Piria.", TOMAS, "+0%", "-2Hz"),
    ("bar_m_9", "El Taba está a pleno.", MATEO, "+0%", "-2Hz"),
    ("bar_m_10", "Vamo el Tabaré.", TOMAS, "+2%", "-2Hz"),
    ("bar_m_11", "Vamo el Bolié.", MATEO, "+2%", "-2Hz"),
    ("bar_m_12", "El Fénix no baja.", TOMAS, "+0%", "-2Hz"),
    ("bar_m_nac_1", "A ver cómo andan los bolsilludos hoy.", MATEO, "+0%", "-2Hz"),
    ("bar_m_nac_2", "Los tricos vienen bravos este año.", TOMAS, "+0%", "-2Hz"),

    # --- 5. Tipsy Guy Outside the Door (Mateo - slow & low) ---
    ("drunk_1", "Totooo... vamo el Manya, dejame pasar que estoy bien...", MATEO, "-18%", "-12Hz"),
    ("drunk_2", "Totooo, vamo Peñarol nomás... una solita y me voy...", MATEO, "-18%", "-12Hz"),
    ("drunk_3", "Toto... arriba el Carbonero... abrime, bo, si yo no tomé nada...", MATEO, "-18%", "-12Hz"),

    # --- 6. Boys Running to the Maquinitas (Mateo - upbeat & higher pitch) ---
    ("boys_1", "¡Vamos a las maquinitas!", MATEO, "+12%", "+22Hz"),
    ("boys_2", "¡Dale, vamos a las maquinitas!", MATEO, "+12%", "+22Hz"),

    # --- 7. Clientas Chatting (Valentina UY & Elena AR) ---
    ("bar_f_1", "Jajaja, no me digas.", VALENTINA, "+2%", "+0Hz"),
    ("bar_f_2", "Che, qué lindo está para la playa hoy.", ELENA, "+0%", "+0Hz"),
    ("bar_f_3", "Qué belleza Piriápolis.", VALENTINA, "+0%", "+0Hz"),
    ("bar_f_4", "Che, qué cara está la temporada, pero linda.", ELENA, "+0%", "+0Hz"),
    ("bar_f_5", "Jajaja, mirá vos qué bárbaro.", VALENTINA, "+2%", "+0Hz"),
    ("bar_f_6", "Sí, sí, claro, después te cuento.", ELENA, "+2%", "+0Hz"),
]

# Continuous ~55s AM Radio Mix (play-by-play + goal + classic Uruguayan radio ads)
SPICA_RADIO_SEGMENTS = [
    ("Estadio Centenario, tarde de fútbol en Montevideo. Sale jugando Peñarol desde el fondo, toca corto por la derecha, cruza la mitad de la cancha con pelota dominada...", TOMAS, "+12%", "+2Hz"),
    ("¡Atención! Remate de media distancia... ¡Gooooooooool! ¡Gooooool de Peñarol! ¡Un zapatazo tremendo al ángulo, lo grita toda la tribuna Ámsterdam!", TOMAS, "+10%", "+5Hz"),
    ("Y recuerde amigo: después del partido, disfrute un buen café y la mejor grapa en Bar El Turista, frente a la rambla de Piriápolis.", MATEO, "+4%", "-2Hz"),
    ("Seguimos en el Centenario. Mueve el equipo rival, presiona arriba el aurinegro, recupera rápido en el medio campo...", TOMAS, "+14%", "+2Hz"),
    ("Con la calidad de siempre, Yerba y Café del Uruguay, acompañando cada domingo de fútbol por radio.", ALVARO, "+2%", "-1Hz"),
    ("¡Se viene Uruguay por la punta izquierda contra Brasil! Centro al área chica, cabezazo... ¡pegó en el travesaño! ¡Se salvó Brasil en el Centenario!", TOMAS, "+14%", "+4Hz"),
    ("Transmite Radio Fútbol Oriental, en el aire para todo el país.", MATEO, "+0%", "-2Hz"),
]

async def generate_spica_radio_mix():
    mix_path = os.path.join(OUT_DIR, "spica_radio_mix.mp3")
    if os.path.exists(mix_path) and os.path.getsize(mix_path) > 5000:
        print("  [skip] spica_radio_mix.mp3 (already exists)")
        return
    print("  [mix]  Generating spica_radio_mix.mp3 (commentary + goals + radio ads)...")
    chunks = bytearray()
    for text, voice, rate, pitch in SPICA_RADIO_SEGMENTS:
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                chunks.extend(chunk["data"])
    with open(mix_path, "wb") as f:
        f.write(chunks)
    print(f"  [ok]   spica_radio_mix.mp3 ({len(chunks) // 1024} KB)")

async def main():
    print(f"Generating {len(CLIPS)} MP3 clips in {OUT_DIR}...")
    for name, text, voice, rate, pitch in CLIPS:
        out_path = os.path.join(OUT_DIR, f"{name}.mp3")
        if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
            print(f"  [skip] {name}.mp3 (already exists)")
            continue
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
        await comm.save(out_path)
        print(f"  [ok]   {name}.mp3 ({voice})")
    await generate_spica_radio_mix()
    print("Done! All voices generated.")

if __name__ == "__main__":
    asyncio.run(main())
