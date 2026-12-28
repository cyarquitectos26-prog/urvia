# Generador de URVIA City

Fuentes con las que se construyen los archivos de `public/city`. La web no las necesita para compilar: sirven para cambiar la avenida (edificios, pantallas, plaza, luz o cielo) y volver a exportarla.

| Carpeta | Qué contiene |
| --- | --- |
| `generador/` | Modelado de la avenida en Python (`calle.py`, `edificios.py`, `singulares.py`, `ciudad.py`), cálculo de luz indirecta con Embree (`luz.c`, `hornear.py`), exportación (`exportar.py`), puntos de vista de cada pantalla (`foco.py`), texturas, plantas, interiores, personas y cielos (`cielo_dia.c` para el día y el atardecer, `cielo.c` para la noche). |
| `autos/` | Carrocerías de los autos y su exportación. |
| `empaque/` | Compresión de los modelos y atlas de letreros. |

## Cómo se regenera

Requiere Linux, Python 3 con `numpy`, `opencv-python` y `Pillow`, `gcc`, Embree 4, y Blender como módulo (`bpy`) solo para interiores y personas. La variable `CIUDAD` indica la carpeta de trabajo; dentro van `gen/` (esta carpeta `generador`), `out/`, `tex/` y `web/pub/`.

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC luz.c -o libluz.so -lembree4`
2. `python3 exportar.py 110 44` modela la avenida y calcula la luz (muestras por vértice y por punto del suelo).
3. `python3 foco.py` busca desde dónde se ve mejor cada pantalla, contando palmeras, árboles y postes.
4. `gcc -O3 -march=native -ffast-math -fopenmp cielo_dia.c -o cielo_dia -lm` y `./cielo_dia 4096 1024 150 dia.raw` generan el cielo; con `3 1` al final, el del atardecer.
5. `python3 empaca_tex.py 4096` prepara las texturas y `node empaque/comprimir.mjs` los modelos. Los `.bin` se publican con gzip.

Las posiciones de las 21 pantallas están en la lista `PANT` de `ciudad.py` y deben coincidir con `plano` en `lib/city/model.ts`.
