import type { IShoppingItem } from './IShoppingItem'

/**
 * Zones prédéfinies pour la catégorisation des produits
 */
export type ShoppingZone =
  | 'Fruit et Légumes'
  | 'Boisson non alcoolisée'
  | 'Boisson alcoolisée'
  | 'Épicerie'
  | 'Maison'
  | 'Boucherie'
  | 'Poissonnerie'
  | 'Autre' // Pour les produits qui ne rentrent dans aucune catégorie

/**
 * Liste des zones dans l'ordre d'affichage (ordre de passage dans le magasin)
 */
export const SHOPPING_ZONES: ShoppingZone[] = [
  'Fruit et Légumes',
  'Boisson non alcoolisée',
  'Boisson alcoolisée',
  'Épicerie',
  'Maison',
  'Boucherie',
  'Poissonnerie',
  'Autre'
]

/**
 * Produit catégorisé avec sa zone
 */
export interface ICategorizedItem {
  item: IShoppingItem
  zone: ShoppingZone
}

/**
 * Structure pour grouper les produits par zone
 */
export type IItemsByZone = Record<ShoppingZone, IShoppingItem[]>

/**
 * Réponse de catégorisation d'un produit par Gemini
 */
export interface ICategorizationResponse {
  itemId: string
  zone: ShoppingZone
}
