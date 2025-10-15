# Configuration de Stripe pour le système de réservation

## Prérequis

Pour utiliser le système de paiement simulé avec Stripe, suivez ces étapes:

1. Créez un compte sur [Stripe Dashboard](https://dashboard.stripe.com/)
2. Activez le mode "Test Data"
3. Récupérez votre clé API secrète et publique

## Configuration des variables d'environnement

Créez un fichier `.env` à la racine du projet avec le contenu suivant:

```
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_PUBLIC_KEY=pk_test_your_key_here
```

Remplacez `sk_test_your_key_here` et `pk_test_your_key_here` par vos clés API test obtenues sur le dashboard Stripe.

## Utilisation de la carte de test

Pour les tests, utilisez toujours cette carte de test:

- Numéro: 4242 4242 4242 4242
- Date d'expiration: 12/34 (ou toute date future)
- CVC: 123

## Flux de réservation et paiement

1. L'utilisateur sélectionne un véhicule et des dates de réservation
2. Une réservation avec statut `PENDING_PAYMENT` est créée (bloquant le véhicule pour 15 minutes)
3. L'utilisateur est redirigé vers la page de paiement simulé
4. Le backend vérifie que le véhicule est toujours disponible
5. Si disponible, la réservation passe à l'état `APPROUVEE`
6. Si non disponible, un message d'erreur est affiché

## Nettoyage automatique

Les réservations en état `PENDING_PAYMENT` sont automatiquement annulées après 15 minutes si le paiement n'est pas effectué. 