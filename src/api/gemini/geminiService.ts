import { getGenerativeModel, GenerativeModel } from 'firebase/ai'
import { ai } from '@/config/firebase'

/**
 * Service pour interagir avec Firebase AI Logic (Gemini)
 */
export class GeminiService {
  private model: GenerativeModel

  constructor(modelName: string = 'gemini-2.0-flash') {
    this.model = getGenerativeModel(ai, { model: modelName })
  }

  /**
   * Génère du contenu textuel à partir d'un prompt
   * @param prompt - Le prompt à envoyer au modèle
   * @param options - Options supplémentaires pour la génération
   * @returns Le texte généré
   */
  async generateText(
    prompt: string,
    options?: {
      temperature?: number
      maxOutputTokens?: number
      topP?: number
      topK?: number
    }
  ): Promise<string> {
    try {
      const result = await this.model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options?.temperature ?? 0.7,
          maxOutputTokens: options?.maxOutputTokens ?? 2048,
          topP: options?.topP ?? 0.95,
          topK: options?.topK ?? 40
        }
      })

      const response = result.response
      return response.text()
    } catch (error) {
      console.error('Erreur lors de la génération de texte:', error)
      throw new Error(
        error instanceof Error ? `Erreur Gemini: ${error.message}` : 'Erreur inconnue lors de la génération de texte'
      )
    }
  }

  /**
   * Génère du contenu avec un historique de conversation
   * @param messages - Tableau de messages (historique de conversation)
   * @returns Le texte généré
   */
  async generateContentWithHistory(messages: Array<{ role: 'user' | 'model'; content: string }>): Promise<string> {
    try {
      const chat = this.model.startChat({
        history: messages.map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        }))
      })

      const lastMessage = messages[messages.length - 1]
      const result = await chat.sendMessage(lastMessage.content)

      const response = result.response
      return response.text()
    } catch (error) {
      console.error('Erreur lors de la génération avec historique:', error)
      throw new Error(
        error instanceof Error
          ? `Erreur Gemini: ${error.message}`
          : 'Erreur inconnue lors de la génération avec historique'
      )
    }
  }

  /**
   * Crée une nouvelle instance de chat pour une conversation continue
   * @param history - Historique initial de la conversation (optionnel)
   * @returns Une instance de chat
   */
  startChat(history?: Array<{ role: 'user' | 'model'; content: string }>) {
    return this.model.startChat({
      history: history?.map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }))
    })
  }

  /**
   * Catégorise une liste de produits dans des zones prédéfinies
   * @param items - Liste des produits à catégoriser
   * @returns Un tableau de réponses de catégorisation
   */
  async categorizeShoppingItems(
    items: Array<{ id: string; name: string; quantity: number; unit?: string }>
  ): Promise<Array<{ itemId: string; zone: string }>> {
    try {
      // Construire le prompt pour Gemini
      const itemsList = items
        .map((item) => {
          const quantity = item.unit ? `${item.quantity} ${item.unit}` : item.quantity.toString()
          return `- ${item.name} (${quantity}) [ID: ${item.id}]`
        })
        .join('\n')

      const zones = [
        'Fruit et Légumes',
        'Boisson non alcoolisée',
        'Boisson alcoolisée',
        'Épicerie',
        'Maison',
        'Boucherie',
        'Poissonnerie'
      ].join(', ')

      const prompt = `Tu es un assistant qui catégorise des produits de supermarché.

Voici la liste des produits à catégoriser :
${itemsList}

Catégorise chaque produit dans UNE et UNE SEULE des zones suivantes (écris exactement le nom de la zone) :
${zones}

Si un produit ne correspond à aucune zone, pense a chercher si le produit ne fait pas référence à une marque si tu trouve pas alors utilise "Autre".

Retourne UNIQUEMENT un JSON valide au format suivant (sans texte avant ou après) :
[
  { "itemId": "id_du_produit", "zone": "nom_de_la_zone" },
  { "itemId": "id_du_produit", "zone": "nom_de_la_zone" }
]

Assure-toi que :
- Chaque itemId correspond exactement à un ID de la liste
- Chaque zone est écrite exactement comme dans la liste des zones
- Le JSON est valide et parsable
- Tous les produits sont catégorisés`

      const response = await this.generateText(prompt, {
        temperature: 0.3, // Plus bas pour plus de cohérence
        maxOutputTokens: 2048
      })

      // Nettoyer la réponse (enlever les markdown code blocks si présents)
      let cleanedResponse = response.trim()
      if (cleanedResponse.startsWith('```json')) {
        cleanedResponse = cleanedResponse.replace(/^```json\n?/, '').replace(/\n?```$/, '')
      } else if (cleanedResponse.startsWith('```')) {
        cleanedResponse = cleanedResponse.replace(/^```\n?/, '').replace(/\n?```$/, '')
      }

      // Parser le JSON
      const categorization = JSON.parse(cleanedResponse) as Array<{ itemId: string; zone: string }>

      // Valider que tous les items ont été catégorisés
      const categorizedIds = new Set(categorization.map((c) => c.itemId))
      const missingItems = items.filter((item) => !categorizedIds.has(item.id))

      // Ajouter les items manquants dans "Autre"
      missingItems.forEach((item) => {
        categorization.push({ itemId: item.id, zone: 'Autre' })
      })

      return categorization
    } catch (error) {
      console.error('Erreur lors de la catégorisation:', error)
      throw new Error(
        error instanceof Error
          ? `Erreur de catégorisation: ${error.message}`
          : 'Erreur inconnue lors de la catégorisation'
      )
    }
  }
}

// Instance par défaut du service
export const geminiService = new GeminiService()
