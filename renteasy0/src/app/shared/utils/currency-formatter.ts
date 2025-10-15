/**
 * Utilitaire pour le formatage des devises 
 */

/**
 * Formate un montant en Dinars Tunisiens (DT)
 * Cette fonction utilise le code ISO officiel TND puis le remplace par DT pour l'affichage
 * 
 * @param amount - Le montant à formater
 * @param options - Options supplémentaires de formatage
 * @returns Le montant formaté avec le symbole DT
 */
export function formatDT(amount: number, options: {
  minimumFractionDigits?: number,
  maximumFractionDigits?: number
} = {}): string {
  const formatted = new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency: 'TND', // Code ISO officiel pour le Dinar Tunisien
    minimumFractionDigits: options.minimumFractionDigits ?? 0,
    maximumFractionDigits: options.maximumFractionDigits ?? 0
  }).format(amount);
  
  // Remplacer TND par DT dans l'affichage final
  return formatted.replace('TND', 'DT');
} 