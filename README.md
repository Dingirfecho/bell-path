# Bell Path

Web: https://bellpath.ai-q.fit

App de entrenamiento con kettlebells: 24 movimientos en 3D con cámara que rota, un camino de 12 semanas, sesiones en las que la figura marca el ritmo y cuenta, y un diario. En seis idiomas; el principal es inglés.

Sin paso de compilación. `npm run web` la sirve en http://localhost:8080 y `npm test` revisa textos, plan y movimientos.

| Dónde | Qué |
|---|---|
| `apps/web/js/movimientos.js` | los 24 movimientos, como posturas clave |
| `apps/web/js/cuerpo.js` | interpolación y cinemática inversa (de posturas a articulaciones); el significado de cada campo |
| `apps/web/js/escena.js` | figura (viene de Oss!, repo bjj-journey), pesa, luces y cámara |
| `apps/web/js/plan.js` | las 12 semanas, series, repeticiones y qué pesa usar |
| `apps/web/js/app.js` | pantallas, sesión y diario (guardado en el aparato, claves `kb.*`) |
| `apps/web/textos/` | un archivo por idioma, todos con las mismas claves |
| `apps/app`, `apps/ios`, `apps/android` | las apps de las tiendas (Capacitor); `native.js` copia los datos y mantiene la pantalla encendida |
| `store/` | textos, capturas y declaraciones de las tiendas; cómo publicar, en `PUBLICAR.md` |

Al publicar cambios, subir `?v=` en `apps/web/index.html`. Colores por peso: los de las pesas de competición. Three.js es MIT; las letras, OFL.
