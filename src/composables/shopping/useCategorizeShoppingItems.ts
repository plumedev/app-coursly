import { useRequest } from '@/composables/utils/useRequest'
import { geminiService } from '@/api/gemini/geminiService'
import type { IShoppingItem } from '@/interfaces/IShoppingItem'
import type { IItemsByZone, ShoppingZone } from '@/interfaces/ICategory'
import { SHOPPING_ZONES } from '@/interfaces/ICategory'

/**
 * Composable pour catégoriser les produits de la liste de courses
 */
export function useCategorizeShoppingItems() {
  const categorizeItems = async (items: IShoppingItem[]): Promise<IItemsByZone> => {
    if (!items || items.length === 0) {
      return {} as IItemsByZone
    }

    // Préparer les données pour Gemini (seulement les infos nécessaires)
    const itemsForCategorization = items.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit
    }))

    // Appeler Gemini pour catégoriser
    const categorization = await geminiService.categorizeShoppingItems(itemsForCategorization)

    // Créer un map pour faciliter la recherche
    const zoneMap = new Map<string, ShoppingZone>()
    categorization.forEach((cat) => {
      // Valider que la zone est valide, sinon mettre "Autre"
      const validZone = SHOPPING_ZONES.includes(cat.zone as ShoppingZone) ? (cat.zone as ShoppingZone) : 'Autre'
      zoneMap.set(cat.itemId, validZone)
    })

    // Grouper les items par zone
    const itemsByZone = {} as IItemsByZone

    // Initialiser toutes les zones avec des tableaux vides
    SHOPPING_ZONES.forEach((zone) => {
      itemsByZone[zone] = []
    })

    // Assigner chaque item à sa zone
    items.forEach((item) => {
      const zone = zoneMap.get(item.id) || 'Autre'
      itemsByZone[zone].push(item)
    })

    return itemsByZone
  }

  const { data, isLoading, isError, errorMessage, isSuccess, doRequest } = useRequest<IItemsByZone>({
    runServices: categorizeItems
  })

  return {
    categorizeItems: doRequest,
    itemsByZone: data,
    isLoading,
    isError,
    errorMessage,
    isSuccess
  }
}
