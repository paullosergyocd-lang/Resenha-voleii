import json,pathlib,subprocess,urllib.request
root=pathlib.Path("assets/voice")
root.mkdir(parents=True,exist_ok=True)
manifest=pathlib.Path("scripts/voice-transfer.json")
keys=["abertura","azul","laranja","linha","fora","bloqueio","fim","destaque","lote_abertura","lote_pontos","lote_jogadas","lote_arbitragem","lote_pressao","lote_humor","lote_comandos","lote_fim"]
entries={e["key"]:e for e in json.loads(manifest.read_text())} if manifest.exists() else {}
for key in keys + (["fim_partida","vence_azul","vence_laranja","ponto_confirmado","qual_equipe"] if not manifest.exists() else []):
    dst=root/(key+".mp3")
    if not dst.exists():
        e=entries.get(key)
        if not e: raise SystemExit("Falta áudio: "+key)
        tmp=dst.with_suffix(".tmp")
        try:
            req=urllib.request.Request(e["url"],headers={"User-Agent":"ResenhaVoleiPrototype/0.6.3"})
            with urllib.request.urlopen(req,timeout=60) as response:
                data=response.read(15*1024*1024+1)
                if len(data)>15*1024*1024 or len(data)<1000: raise ValueError("Tamanho inválido")
                tmp.write_bytes(data)
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(tmp)],text=True).strip())
            if abs(duration-e["duration"])>3: raise ValueError("Duração inesperada")
            tmp.replace(dst)
        except Exception as exc:
            tmp.unlink(missing_ok=True)
            raise SystemExit("Falha ao importar "+key+": "+type(exc).__name__) from None
    subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",str(dst)],check=True,stdout=subprocess.DEVNULL)
    print("Áudio verificado:",key)
