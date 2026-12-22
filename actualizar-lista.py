# Lee mods.zip y arma mods-lista.js (la lista q usa el comprobador de la web)
# Correrlo cada vez q se cambie el zip:   python actualizar-lista.py
import zipfile, json, os, datetime

aca = os.path.dirname(os.path.abspath(__file__))
z = zipfile.ZipFile(os.path.join(aca, "mods.zip"))

# solo los .jar, sin las carpetas
mods = sorted(os.path.basename(n) for n in z.namelist() if n.lower().endswith(".jar"))

with open(os.path.join(aca, "mods-lista.js"), "w", encoding="utf-8") as f:
    f.write("// generado con actualizar-lista.py, no tocar a mano\n")
    f.write("const MODS_FECHA = \"" + str(datetime.date.today()) + "\"; // dia en q se corrio el script\n")
    f.write("const MODS_ZIP = " + json.dumps(mods, indent=2, ensure_ascii=False) + ";\n")

print("listo,", len(mods), "mods")
