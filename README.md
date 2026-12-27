# Aymo Shop — Mode masculine

Boutique en ligne (React + Vite) avec base de données Supabase.
Paiement à la livraison, livraison 58 wilayas (domicile / bureau), site en français et en arabe.

## Pages
- `/#/` accueil · `/#/boutique` catalogue · `/#/produit/:slug` fiche produit avec formulaire de commande
- `/#/panier` panier + commande · `/#/admin` administration (commandes, produits, prix de livraison)

## Administration
Seuls les e-mails présents dans la table `admins` ont accès à `/#/admin`
(actuellement : `aymoshop6@gmail.com`). Première connexion : « Créer le compte admin », puis confirmer l'e-mail.

## Réglages
- Téléphone, WhatsApp, réseaux sociaux : `src/config.ts`
- Clé Supabase : `.env` (clé *publishable*, publique par nature ; l'accès aux données est protégé par les règles RLS).

## Développement
```bash
npm install
npm run dev
```
Chaque push sur `main` déploie le site sur GitHub Pages (`.github/workflows/deploy.yml`).
