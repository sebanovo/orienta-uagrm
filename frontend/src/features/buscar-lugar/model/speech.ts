/** Subconjunto de Web Speech API: TypeScript no incluye el constructor. */
export interface ResultadoVoz {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export interface Reconocedor {
  lang: string;
  interimResults: boolean;
  onresult: ((event: ResultadoVoz) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

type ReconocedorConstructor = new () => Reconocedor;

declare global {
  interface Window {
    SpeechRecognition?: ReconocedorConstructor;
    webkitSpeechRecognition?: ReconocedorConstructor;
  }
}

export function obtenerReconocedor(): ReconocedorConstructor | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}
