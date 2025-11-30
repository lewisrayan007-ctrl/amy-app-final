import { GoogleGenAI, Chat, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION, EMOTION_ANALYSIS_PROMPT } from '../constants';
import { Message, AuraColors } from '../types';

let ai: GoogleGenAI | null = null;
let chatSession: Chat | null = null;

// --- CONSTANTES DE CONFIGURATION STRICTE ---
type EmotionCategory = 'JOY' | 'SADNESS' | 'ANGER' | 'ANXIETY' | 'CALM';

// MODIFICATION : Palettes "Mindify" - Tons Nature & Sauge
const EMOTION_PALETTES: Record<EmotionCategory, { start: string; end: string; defaultLabel: string }> = {
    JOY: { 
        start: '#F5F7F4', // Base Sauge très clair
        end: '#FEF3C7',   // Jaune soleil
        defaultLabel: 'Rayonnante' 
    },
    SADNESS: { 
        start: '#F5F7F4', 
        end: '#E0E7FF',   // Bleu doux
        defaultLabel: 'Mélancolique' 
    },
    ANGER: { 
        start: '#F5F7F4', 
        end: '#FEE2E2',   // Rouge pâle
        defaultLabel: 'Intense' 
    },
    ANXIETY: { 
        start: '#F5F7F4', 
        end: '#EBE3EB',   // Violet pâle
        defaultLabel: 'Anxieuse' 
    },
    CALM: { 
        start: '#F5F7F4', 
        end: '#E6EBE3',   // Vert Sauge apaisant
        defaultLabel: 'Sereine' 
    }
};

const initializeGemini = () => {
  if (!process.env.API_KEY) {
    console.error("API_KEY is missing");
    return;
  }
  if (!ai) {
    try {
      ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    } catch (error) {
      console.error("Failed to initialize Gemini:", error);
    }
  }
};

export const resetChatSession = () => {
    chatSession = null;
};

export const getChatSession = (systemInstructionOverride?: string): Chat => {
  initializeGemini();

  if (!chatSession && ai) {
    chatSession = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: systemInstructionOverride || SYSTEM_INSTRUCTION,
        temperature: 0.7, // Ton humain
      },
    });
  }

  if (!chatSession) {
    throw new Error("Chat session could not be initialized. Check API Key.");
  }

  return chatSession;
};

// --- FEATURE: RITUEL DU SOIR ---
export const startEveningRitualSession = (): string => {
    resetChatSession(); // Force une nouvelle session propre
    const EVENING_INSTRUCTION = `
    Tu passes en mode RITUEL DU SOIR. 
    Ton but est de guider l'utilisatrice en 3 étapes distinctes :
      1. La Décharge : Demande-lui de vider son sac sur sa journée (ce qui a pesé, ce qui a stressé).
      2. Le Recul : Une fois qu'elle a répondu, pose une question douce pour l'aider à trouver du positif, une leçon ou un moment de gratitude.
      3. La Synthèse : Propose-lui de transformer cet échange en une page de journal pour clore la journée.
    
    Ton ton doit être calme, nocturne, lent et apaisant. Fais des phrases courtes.
    `;
    
    getChatSession(EVENING_INSTRUCTION);
    return "Bonsoir. Prenons 10 minutes pour fermer cette journée ensemble. De quoi as-tu besoin de te décharger ce soir ? Raconte-moi tout, je t'écoute.";
};

/**
 * Envoie un message à Gemini.
 */
export const sendMessageToGemini = async (message: string, audioBase64?: string, mimeType: string = 'audio/webm'): Promise<string> => {
  try {
    const session = getChatSession();
    
    let parts: any[] = [];

    // Si on a de l'audio, on l'ajoute comme une partie 'inlineData'
    if (audioBase64) {
      parts.push({
        inlineData: {
          data: audioBase64,
          mimeType: mimeType
        }
      });
    }

    // Si on a du texte, on l'ajoute
    if (message) {
      parts.push({ text: message });
    }

    if (parts.length === 0) return "";

    const result = await session.sendMessage({ message: parts });
    return result.text || "Je t'écoute.";
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    return "Je ressens une petite perturbation technique. Peux-tu répéter ?";
  }
};

/**
 * ANALYSE STRICTE DE L'ÉMOTION
 * Force la catégorisation dans l'une des 5 palettes définies.
 */
export const analyzeUserEmotion = async (userMessage: string): Promise<AuraColors> => {
    initializeGemini();
    console.log("🔍 [AURA] Analyse stricte pour :", userMessage);

    if (!ai || !userMessage) return { ...EMOTION_PALETTES.CALM, moodName: "Neutre" };

    const strictPrompt = `
    Tu es un moteur de classification émotionnelle strict.
    Analyse le message de l'utilisateur : "${userMessage}"
    
    Tâche : Classe ce message dans UNE SEULE des 5 catégories suivantes :
    1. JOY (Bonheur, Joie, Gratitude, Soulagement, Fierté, Enthousiasme)
    2. SADNESS (Tristesse, Déception, Fatigue lourde, Solitude, Nostalgie)
    3. ANGER (Colère, Frustration, Irritation, Révolte)
    4. ANXIETY (Peur, Stress, Angoisse, Confusion, Doute)
    5. CALM (Neutre, Calme, Pensif, Reposé, Ennui)

    🚨 RÈGLES CRITIQUES (NÉGATIONS) :
    - Si l'utilisateur dit "pas bien", "pas top", "pas le moral", "pas terrible", c'est AUTOMATIQUEMENT SADNESS ou ANXIETY.
    - Ne classe JAMAIS dans JOY si le mot "bien" ou "bon" est précédé de "ne ... pas" ou "pas".

    FORMAT DE RÉPONSE ATTENDU (Texte brut, Majuscules) :
    CATEGORIE|Etiquette_Affichee

    Exemple 1 : JOY|Heureuse
    Exemple 2 : SADNESS|Triste
    Exemple 3 : CALM|Tranquille
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: strictPrompt,
            config: { 
                temperature: 0.0, // Zéro créativité pour la classification
                maxOutputTokens: 20 
            }
        });
        
        const text = response.text?.trim() || "";
        console.log("🧠 [AURA] Gemini Raw Output :", text);

        const [categoryKey, label] = text.split('|').map(s => s.trim());
        const upperCategory = categoryKey?.toUpperCase() as EmotionCategory; // Normalisation MAJUSCULES
        
        // 1. Vérification Match Direct
        if (EMOTION_PALETTES[upperCategory]) {
            const palette = EMOTION_PALETTES[upperCategory];
            console.log(`✅ [AURA] Matched Category: ${upperCategory} -> ${palette.start}/${palette.end}`);
            
            return {
                start: palette.start,
                end: palette.end,
                moodName: label || palette.defaultLabel
            };
        }

        // 2. Fallback Intelligent (Regex)
        // ORDRE IMPORTANT : On vérifie les émotions négatives AVANT les positives pour attraper les "pas bien".
        console.warn("⚠️ [AURA] Category match failed, attempting keyword fallback on:", text);
        const lowerText = (userMessage + " " + text).toLowerCase();
        
        // Négatif / Anxiété / Colère
        if (lowerText.match(/pas bien|pas top|mal|triste|seule|déprim|fatigue|pleur/)) 
            return { ...EMOTION_PALETTES.SADNESS, moodName: "Triste" };
            
        if (lowerText.match(/colère|énervé|fous|rage|chiant/)) 
            return { ...EMOTION_PALETTES.ANGER, moodName: "Contrariée" };
            
        if (lowerText.match(/peur|stress|angoisse|panique/)) 
            return { ...EMOTION_PALETTES.ANXIETY, moodName: "Stressée" };

        // Positif (Seulement si aucun négatif n'a été trouvé avant)
        // J'ai retiré "bien" seul car trop risqué. On cherche des mots forts.
        if (lowerText.match(/joie|heureu|content|super|génial|top|magnifique/)) 
            return { ...EMOTION_PALETTES.JOY, moodName: "Positive" };

        // Défaut Absolu
        return { ...EMOTION_PALETTES.CALM, moodName: "Pensif" };

    } catch (error) {
        console.error("❌ [AURA] Analysis Error", error);
        return { ...EMOTION_PALETTES.CALM, moodName: "Neutre" };
    }
}

export const generateSpeechFromText = async (text: string): Promise<string | null> => {
  initializeGemini();
  if (!ai) return null;

  try {
    const cleanText = text.replace(/[*#]/g, '');

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: cleanText }] }],
      config: {
        responseModalities: [Modality.AUDIO], 
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return audioData || null;

  } catch (error) {
    console.error("TTS generation failed:", error);
    return null;
  }
};

export const generateJournalEntry = async (messages: Message[], context?: 'EVENING'): Promise<string> => {
  initializeGemini();
  if (!ai) return "";

  const conversationHistory = messages
    .filter(m => m.text && m.text !== "Message audio") 
    .map(m => `${m.role === 'user' ? 'Moi' : 'AMY'}: ${m.text}`)
    .join('\n');

  let prompt = "";
  
  if (context === 'EVENING') {
      prompt = `
        Voici le Rituel du Soir de l'utilisatrice :
        ---
        ${conversationHistory}
        ---
        Rédige une entrée de journal de fin de journée ("Je").
        Structure :
        1. Ce que je dépose (difficultés).
        2. Ce que je retiens (leçons/gratitude).
        3. Une affirmation pour bien dormir.
        Ton doux et apaisant. Env. 100 mots.
      `;
  } else {
      prompt = `
        Voici une conversation récente :
        ---
        ${conversationHistory}
        ---
        Rédige une entrée de journal intime ("Je").
        Synthétise mes émotions, mes défis et les apprentissages.
        Sois introspectif, doux et constructif. Env. 100 mots.
      `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
    });
    return response.text?.trim() || "Impossible de générer le résumé.";
  } catch (error) {
    console.error("Journal generation failed:", error);
    return "Erreur lors de la création du journal.";
  }
};

export const generateTrendComment = async (mood: string): Promise<string> => {
    initializeGemini();
    if (!ai) return "Tu sembles sur la bonne voie.";
    
    const prompt = `
      L'utilisateur se sent : "${mood}".
      Génère une phrase très courte (max 10 mots), empathique et perspicace.
      Parle-lui directement ("Tu...").
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text?.trim() || "Prends soin de toi aujourd'hui.";
    } catch {
        return "Prends soin de toi aujourd'hui.";
    }
}

// --- FEATURE: INSIGHT CARD (MANTRA HYPER-PERSONNALISÉ) ---
export const generateMantra = async (messages: Message[]): Promise<{mantra: string, theme: string}> => {
    initializeGemini();
    // Default fallback
    const fallback = { mantra: "Respire, ce moment t'appartient.", theme: "Paix intérieure" };
    
    if (!ai) return fallback;

    // Filtre les messages pertinents (User et AMY)
    const conversationHistory = messages
        .filter(m => m.text && m.text.length > 3)
        .slice(-8) // Prend les 8 derniers échanges pour avoir le contexte récent
        .map(m => `[${m.role === 'user' ? 'UTILISATEUR' : 'AMY'}] : ${m.text}`)
        .join("\n");

    // Si pas assez de contexte, mantra générique
    if (conversationHistory.length < 20) {
        return { mantra: "Chaque respiration est un nouveau départ.", theme: "Commencement" };
    }
    
    const prompt = `
    CONTEXTE : Voici la conversation récente entre l'utilisateur et son IA de soutien (AMY).
    ---
    ${conversationHistory}
    ---
    
    MISSION : Agis comme un sage stoïcien et bienveillant. Analyse la conversation ci-dessus.
    1. Identifie le blocage émotionnel principal (ex: Culpabilité, Peur de l'échec, Fatigue, Colère, Deuil).
    2. Génère une phrase (Mantra) courte (max 15 mots), poétique et percutante, qui agit comme un antidote à cette émotion.
       - La phrase doit être à la 2ème personne du singulier ("Tu...") ou à l'impératif doux ("Laisse...", "Respire...").
       - Exemple : Si l'utilisateur parle de rupture -> "Laisse partir ce qui ne cherche pas à rester."
    3. Définis un THÈME court (1-3 mots).

    FORMAT DE RÉPONSE :
    Renvoie UNIQUEMENT un objet JSON valide.
    {
      "mantra": "Texte du mantra ici",
      "theme": "Thème détecté"
    }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Flash est suffisant et rapide pour ça
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        
        const result = JSON.parse(response.text || "{}");
        return {
            mantra: result.mantra || fallback.mantra,
            theme: result.theme || fallback.theme
        };
    } catch (error) {
        console.error("Mantra generation failed:", error);
        return fallback;
    }
};

/**
 * GÉNÉRATION D'IMAGE VISUELLE (VIRAL) AVEC NANO BANANA
 * Crée un fond abstrait esthétique basé sur l'émotion.
 * OPTIMISÉ POUR INSTAGRAM / VIRALITÉ
 */
export const generateMantraVisual = async (mood: string): Promise<string | null> => {
    initializeGemini();
    if (!ai) return null;

    let stylePrompt = "";
    
    // Définition de styles artistiques forts selon l'humeur
    const moodLower = mood.toLowerCase();
    
    if (moodLower.match(/joie|heureu|content|positive|rayonnante|commencement|espoir/)) {
        stylePrompt = "Fresh spring greens, soft morning sunlight, blooming white flowers, nature aesthetic, clean minimalist photography, bright and uplifting, sage green tones.";
    } else if (moodLower.match(/triste|mélancolique|fatigue|seule|deuil/)) {
        stylePrompt = "Soft gentle rain on leaves, muted greens and greys, nature macro photography, calming water ripples, zen atmosphere, emotional and deep.";
    } else if (moodLower.match(/colère|intense|énervé|frustration/)) {
        stylePrompt = "Deep forest shadows, intense dark green foliage, dramatic lighting, textured bark, powerful nature aesthetic, storm clouds clearing.";
    } else if (moodLower.match(/stress|anxieuse|peur|doute/)) {
        stylePrompt = "Calming bamboo forest, soft mist, gentle river flow, balanced stones, zen garden aesthetic, peaceful and structured, light green tones.";
    } else {
        // Calme / Neutre / Paix
        stylePrompt = "Minimalist eucalyptus leaves, clean white background, soft shadows, spa wellness aesthetic, fresh and organized, botanical illustration style.";
    }

    const imagePrompt = `
    Create an aesthetic vertical nature-inspired wallpaper perfect for an Instagram Story background.
    
    Artistic Direction: ${stylePrompt}
    
    Quality Keywords: 8k resolution, cinematic lighting, natural texture, soft focus, editorial wellness design.
    
    IMPORTANT: NO TEXT, NO FACES, NO PEOPLE, NO OBJECTS. Just pure nature atmosphere, texture and color.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image', // NANO BANANA
            contents: imagePrompt,
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (error) {
        console.error("Image generation failed:", error);
        return null;
    }
};

// --- FEATURE: S.O.S WHISPER ---
export const generateSOSMessages = async (mood: string): Promise<string[]> => {
    initializeGemini();
    if (!ai) return ["Salut, tu as 5 min ?", "Coucou, petit coup de mou...", "Besoin de parler un peu."];

    const prompt = `
    L'utilisatrice se sent : "${mood}". Elle a besoin de parler à une amie mais n'ose pas déranger.
    Rédige 3 options de messages courts (SMS/WhatsApp) qu'elle peut envoyer.
    
    Ton : Doux, sans pression, vulnérable mais digne.
    Format : Renvoie une liste JSON simple de 3 chaînes de caractères. Ex: ["msg1", "msg2", "msg3"]
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });
        return JSON.parse(response.text) as string[];
    } catch (error) {
        return ["Coucou, j'ai un petit coup de mou, tu aurais 5 min ?", "Salut, je pense à toi, on peut s'appeler ?", "Besoin d'une voix amie, dis-moi si tu es dispo."];
    }
};