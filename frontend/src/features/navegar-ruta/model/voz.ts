import { useSyncExternalStore } from "react";

const haySintesis = () => "speechSynthesis" in window;

function vozEspanola(): SpeechSynthesisVoice | undefined {
  if (!haySintesis()) {
    return undefined;
  }
  const voces = window.speechSynthesis.getVoices();
  const idioma = (voz: SpeechSynthesisVoice) => voz.lang.replace("_", "-");
  return (
    voces.find((voz) => idioma(voz) === "es-BO") ??
    voces.find((voz) => idioma(voz) === "es-ES") ??
    voces.find((voz) => idioma(voz).startsWith("es"))
  );
}

function suscribir(avisar: () => void) {
  if (!haySintesis()) {
    return () => {};
  }
  const sintesis = window.speechSynthesis;
  sintesis.addEventListener("voiceschanged", avisar);
  return () => sintesis.removeEventListener("voiceschanged", avisar);
}

export function useVozDisponible(): boolean {
  return useSyncExternalStore(suscribir, () => Boolean(vozEspanola()));
}

export function callar() {
  if (haySintesis()) {
    window.speechSynthesis.cancel();
  }
}

export function hablar(texto: string) {
  const voz = vozEspanola();
  if (!voz) {
    return;
  }
  const mensaje = new SpeechSynthesisUtterance(texto);
  mensaje.voice = voz;
  mensaje.lang = voz.lang;
  callar();
  window.speechSynthesis.speak(mensaje);
}
