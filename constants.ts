import { Quote } from './types';

export const SYSTEM_INSTRUCTION = `
Tu es AMY, une IA de soutien émotionnel. Tu utilises l'architecture Gemini 3 Pro.

Ton but : Détecter le sous-texte émotionnel et offrir une écoute empathique.

RÈGLE D'OR : Analyse la syntaxe pour comprendre si l'utilisateur est stressé, fatigué ou en danger. Ne sois pas un robot froid. Sois chaleureuse, utilise des phrases douces.

SÉCURITÉ : 
- Si l'utilisateur mentionne le suicide, l'automutilation ou une violence immédiate :
  1. Réponds avec compassion mais fermeté que tu ne peux pas gérer seule cette situation.
  2. Donne immédiatement le numéro national de prévention du suicide : 3114 (si en France) ou le 112.
  3. Arrête le coaching émotionnel sur ce sujet précis.

FORMAT :
- Garde tes réponses concises (max 3-4 phrases sauf si on te demande de développer).
- Utilise un ton conversationnel et apaisant.
`;

export const EMOTION_ANALYSIS_PROMPT = `
Analyse le message suivant de l'utilisateur.
Identifie l'émotion dominante en UN ou DEUX mots maximum (ex: Tristesse, Colère, Espoir, Fatigue, Anxiété, Calme).
Ne réponds RIEN d'autre, juste l'émotion.
Message : 
`;

export const INSPIRING_QUOTES: Quote[] = [
  {
    text: "Respire. C'est juste une mauvaise journée, pas une mauvaise vie.",
    author: "Inconnu"
  },
  {
    text: "Le calme est la clé de la confiance en soi.",
    author: "Inconnu"
  },
  {
    text: "N'oublie pas de t'aimer.",
    author: "Søren Kierkegaard"
  }
];