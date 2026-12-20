<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/includes/route_content.php';

$db = db_connect();
$circuits = get_circuits($db);
$user = current_user();
$language = (($_GET['lang'] ?? 'fr') === 'en') ? 'en' : 'fr';
?>
<!DOCTYPE html>
<html lang="<?= e($language) ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $language === 'en' ? 'Explore Nice at your own pace · YumTrip' : 'Découvrez Nice à votre rythme · YumTrip' ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/index.css?v=<?= filemtime(__DIR__ . '/css/index.css') ?>">
</head>
<body>
    <header class="topbar">
        <div class="container nav">
            <a href="index.php" class="brand" aria-label="YumTrip - Food Tours, accueil">
                <img class="brand-logo" src="assets/images/logo.png" alt="YumTrip - Food Tours">
            </a>
            <nav class="menu">
                <a href="index.php"><?= $language === 'en' ? 'Home' : 'Accueil' ?></a>
                <a href="#circuits"><?= $language === 'en' ? 'Routes' : 'Circuits' ?></a>
                <a href="#experience"><?= $language === 'en' ? 'Plan your visit' : 'Préparer sa visite' ?></a>
                <a href="panier.php"><?= $language === 'en' ? 'Cart' : 'Panier' ?></a>
                <a href="index.php?lang=<?= $language === 'en' ? 'fr' : 'en' ?>" lang="<?= $language === 'en' ? 'fr' : 'en' ?>" aria-label="<?= $language === 'en' ? 'Voir en français' : 'View in English' ?>"><?= $language === 'en' ? 'FR' : 'EN' ?></a>
                <?php if ($user): ?>
                    <a href="profil.php"><?= $language === 'en' ? 'My account' : 'Mon compte' ?></a>
                    <a href="deconnexion.php" class="btn"><?= $language === 'en' ? 'Log out' : 'Déconnexion' ?></a>
                <?php else: ?>
                    <a href="connexion.php"><?= $language === 'en' ? 'Log in' : 'Connexion' ?></a>
                    <a href="inscription.php" class="btn"><?= $language === 'en' ? 'Sign up' : 'S’inscrire' ?></a>
                <?php endif; ?>
            </nav>
        </div>
    </header>

    <main>
        <section class="hero">
            <div class="container hero-content">
                <span class="eyebrow"><?= $language === 'en' ? 'Self-guided cultural routes' : 'Circuits culturels en autonomie' ?></span>
                <h1><?= $language === 'en' ? 'Discover Nice, one street at a time.' : 'Découvrez Nice, une rue après l’autre.' ?></h1>
                <p><?= $language === 'en' ? 'Explore two carefully described walks through the city. Routes are self-guided; food stops are optional and not included.' : 'Explorez deux itinéraires documentés à travers la ville. Les parcours sont autonomes ; les arrêts gourmands sont facultatifs et non inclus.' ?></p>
                
                <div class="cta-row">
                    <a href="#circuits" class="btn btn-primary"><?= $language === 'en' ? 'Explore routes' : 'Découvrir les circuits' ?></a>
                    <?php if (!$user): ?><a href="inscription.php" class="btn btn-secondary"><?= $language === 'en' ? 'Create an account' : 'Créer mon compte' ?></a><?php endif; ?>
                </div>
            </div>
        </section>

        <section class="section" id="circuits">
            <div class="container">
                <div class="section-head">
                    <div>
                        <div class="eyebrow"><?= $language === 'en' ? 'Explore' : 'Nos parcours' ?></div>
                        <h2><?= $language === 'en' ? 'Independent walks in Nice' : 'Des circuits autonomes à Nice' ?></h2>
                    </div>
                </div>

                <div class="grid">
                    <?php foreach ($circuits as $circuit): ?>
                        <?php $routeCard = route_content($circuit['slug'], $language); ?>
                        <article class="card">
                            <img src="<?= e($circuit['image']) ?>" alt="<?= e($routeCard['title'] ?? $circuit['name']) ?>">
                            <div class="card-body">
                                <span class="badge"><?= e($routeCard['difficulty'] ?? $circuit['difficulty']) ?></span>
                                <h3><?= e($routeCard['title'] ?? $circuit['name']) ?></h3>
                                <div class="meta">
                                    <span><?= e($routeCard['duration'] ?? $circuit['duration']) ?></span>
                                    <span><?= $language === 'en' ? 'Start: ' : 'Départ : ' ?><?= e($circuit['start_point']) ?></span>
                                </div>
                                <p><?= e($routeCard['description'] ?? $circuit['description']) ?></p>
                                <div class="card-footer">
                                    <div class="price"><?= (int) ($circuit['price_defined'] ?? 1) === 1 && (float) $circuit['price'] > 0 ? number_format((float) $circuit['price'], 2, ',', ' ') . ' €' : ($language === 'en' ? 'Price to be determined' : 'Tarif à définir') ?></div>
                                    <a class="btn btn-primary" href="circuit.php?slug=<?= urlencode($circuit['slug']) ?>&amp;lang=<?= e($language) ?>"><?= $language === 'en' ? 'View route' : 'Voir le circuit' ?></a>
                                </div>
                            </div>
                        </article>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>

        <section class="section" id="experience">
            <div class="container">
                <div class="section-head">
                    <div>
                        <div class="eyebrow"><?= $language === 'en' ? 'Plan ahead' : 'À savoir' ?></div>
                        <h2><?= $language === 'en' ? 'Useful details before setting out' : 'Les informations utiles avant le départ' ?></h2>
                    </div>
                </div>

                <div class="feature-grid">
                    <div class="feature">
                        <div class="icon" aria-hidden="true">🏛️</div>
                        <h4><?= $language === 'en' ? 'Heritage stops' : 'Étapes patrimoniales' ?></h4>
                        <p><?= $language === 'en' ? 'Each route lists its stops in order and links to reference sources.' : 'Chaque circuit présente ses étapes dans l’ordre et renvoie vers des sources de référence.' ?></p>
                    </div>
                    <div class="feature">
                        <div class="icon" aria-hidden="true">🍽️</div>
                        <h4><?= $language === 'en' ? 'Optional food stops' : 'Pauses gourmandes facultatives' ?></h4>
                        <p><?= $language === 'en' ? 'Any purchase is individual and not included; no partnership is represented.' : 'Tout achat est individuel et non inclus ; aucun partenariat n’est annoncé.' ?></p>
                    </div>
                    <div class="feature">
                        <div class="icon" aria-hidden="true">☀️</div>
                        <h4><?= $language === 'en' ? 'Check conditions' : 'Vérifiez les conditions' ?></h4>
                        <p><?= $language === 'en' ? 'Opening hours, access, weather, works and events may change; verify them before your visit.' : 'Horaires, accès, météo, travaux et événements peuvent évoluer ; vérifiez-les avant votre visite.' ?></p>
                    </div>
                </div>
            </div>
        </section>

        <section class="section" aria-label="<?= $language === 'en' ? 'Route notice' : 'Information sur les circuits' ?>">
            <div class="container notice-box"><?= $language === 'en' ? 'Distances and durations are design estimates, not GPS measurements. Route prices are to be determined; booking and checkout are unavailable.' : 'Distances et durées estimatives de conception, non mesurées par GPS. Tarifs à définir ; réservation et commande en ligne indisponibles.' ?></div>
        </section>
    </main>

    <footer class="footer">
        <div class="container footer-inner">


        </div>
    </footer>
</body>
</html>
