// Script de récupération pour débloquer l'application
// Exécuter ce script dans la console du navigateur si vous êtes bloqué

(function recoverFromModalHang() {
  // Supprimer tous les éléments modaux qui pourraient être bloquants
  const modals = document.querySelectorAll('.modal');
  modals.forEach(modal => modal.remove());
  
  // Supprimer tous les backdrops de modal
  const backdrops = document.querySelectorAll('.modal-backdrop');
  backdrops.forEach(backdrop => backdrop.remove());
  
  // Supprimer les classes qui bloquent le scrolling sur le body
  document.body.classList.remove('modal-open');
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
  
  // Nettoyer le localStorage si nécessaire
  // localStorage.removeItem('selectedClient');
  
  console.log('Récupération terminée. La page devrait maintenant être débloquée.');
  console.log('Si vous êtes toujours bloqué, essayez de rafraîchir la page en appuyant sur F5.');
})(); 