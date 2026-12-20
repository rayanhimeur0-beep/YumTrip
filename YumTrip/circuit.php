<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/includes/functions.php';
require_once __DIR__ . '/includes/route_content.php';

$db = db_connect();
$slug = $_GET['slug'] ?? null;
$circuit = $slug ? get_circuit_by_slug($db, $slug) : null;
$language = (($_GET['lang'] ?? 'fr') === 'en') ? 'en' : 'fr';
$route = $slug ? route_content((string) $slug, $language) : null;
$user = current_user();

if (!$circuit) {
    redirect(app_url('index.php'));
}

$message = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['reserve'])) {
    if (!is_logged_in()) {
        redirect(app_url('connexion.php'));
    }

    try {
        $order = create_order($db, (int) $_SESSION['user_id'], (int) $circuit['id'], 1);
        $message = 'Votre réservation a bien été enregistrée. Référence : #' . $order['order_id'] . ' – Total : ' . number_format((float) $order['total'], 2, ',', ' ') . ' €';
    } catch (Exception $e) {
        $message = $e->getMessage();
    }
}
$routeName = $route['title'] ?? $circuit['name'];
$routeDescription = $route['description'] ?? $circuit['description'];
$priceDefined = (int) ($circuit['price_defined'] ?? 1) === 1 && (float) $circuit['price'] > 0;
$routeSteps = $route['steps'] ?? array_map(static function ($point) {
    return [trim($point), ''];
}, explode(',', $circuit['points']));
?>
<!DOCTYPE html>
<html lang="<?= e($language) ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($routeName) ?> · YumTrip</title>
    <link rel="stylesheet" href="css/circuit.css?v=<?= filemtime(__DIR__ . '/css/circuit.css') ?>">
</head>
<body>
    <header class="topbar">
        <div class="container nav">
            <a href="index.php" class="brand" aria-label="YumTrip - Food Tours, accueil">
                <img class="brand-logo" src="assets/images/logo.png" alt="YumTrip - Food Tours">
            </a>
            <nav aria-label="<?= $language === 'en' ? 'Main navigation' : 'Navigation principale' ?>">
                <a href="index.php"><?= $language === 'en' ? 'Home' : 'Accueil' ?></a>
                <a href="circuit.php?slug=<?= urlencode((string) $slug) ?>&amp;lang=<?= $language === 'en' ? 'fr' : 'en' ?>" lang="<?= $language === 'en' ? 'fr' : 'en' ?>" aria-label="<?= $language === 'en' ? 'Voir en français' : 'View in English' ?>"><?= $language === 'en' ? 'FR' : 'EN' ?></a>
                <a href="profil.php"><?= $language === 'en' ? 'My account' : 'Mon compte' ?></a>
            </nav>
        </div>
    </header>

    <main class="container hero">
        <div class="hero-card">
            <img src="<?= e($circuit['image']) ?>" alt="<?= e($routeName) ?>">
            <div class="hero-content">
                <span class="badge"><?= e($route['difficulty'] ?? $circuit['difficulty']) ?></span>
                <h1><?= e($routeName) ?></h1>
                <div class="meta">
                    <span>⏱️ <?= e($route['duration'] ?? $circuit['duration']) ?></span>
                    <span>📍 <?= e($route['start'] ?? $circuit['start_point']) ?></span>
                </div>
                <p><?= e($routeDescription) ?></p>

                <div class="price-box">
                    <div><?= $language === 'en' ? 'Price' : 'Tarif' ?></div>
                    <div class="big-price"><?= $priceDefined ? number_format((float) $circuit['price'], 2, ',', ' ') . ' €' : ($language === 'en' ? 'To be determined' : 'À définir') ?></div>
                </div>

                <?php if ($priceDefined): ?>
                    <form method="post">
                        <input type="hidden" name="reserve" value="1">
                        <button type="submit"><?= $language === 'en' ? 'Book this route' : 'Réserver ce circuit' ?></button>
                    </form>

                    <form method="post" action="panier.php" class="secondary-btn">
                        <input type="hidden" name="action" value="add">
                        <input type="hidden" name="circuit_id" value="<?= (int) $circuit['id'] ?>">
                        <button type="submit"><?= $language === 'en' ? 'Add to cart' : 'Ajouter au panier' ?></button>
                    </form>
                <?php else: ?>
                    <p class="notice"><?= $language === 'en' ? 'This self-guided route is not currently bookable online.' : 'Ce circuit autonome ne peut pas être réservé en ligne pour le moment.' ?></p>
                <?php endif; ?>

                <?php if ($message): ?>
                    <div class="success"><?= e($message) ?></div>
                <?php endif; ?>
            </div>
        </div>
    </main>

    <section class="container section">
        <?php if ($route): ?>
            <div class="route-summary">
                <p><strong><?= $language === 'en' ? 'Distance' : 'Distance' ?> :</strong> <?= e($route['distance']) ?></p>
                <p><strong><?= $language === 'en' ? 'Start' : 'Départ' ?> :</strong> <?= e($route['start']) ?> · <strong><?= $language === 'en' ? 'Finish' : 'Arrivée' ?> :</strong> <?= e($route['finish']) ?></p>
                <p class="notice"><?= e($route['estimate']) ?></p>
            </div>
            <div class="route-steps">
                <h2><?= $language === 'en' ? 'Route, in order' : 'Étapes, dans l’ordre' ?></h2>
                <ol>
                    <?php foreach ($routeSteps as $step): ?>
                        <li>
                            <h3><?= e($step[0]) ?></h3>
                            <?php if ($step[1] !== ''): ?><p><?= e($step[1]) ?></p><?php endif; ?>
                        </li>
                    <?php endforeach; ?>
                </ol>
            </div>
            <aside class="panel food-stop">
                <h2><?= e($route['food']['title']) ?></h2>
                <p><?= e($route['food']['text']) ?></p>
                <ul>
                    <?php foreach ($route['food']['links'] as $link): ?>
                        <li><a href="<?= e($link[1]) ?>" target="_blank" rel="noopener noreferrer"><?= e($link[0]) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </aside>
            <aside class="panel">
                <h2><?= $language === 'en' ? 'Before you go' : 'Avant de partir' ?></h2>
                <p><?= e($route['seasonal']) ?></p>
            </aside>
            <section class="sources" aria-labelledby="sources-heading">
                <h2 id="sources-heading"><?= $language === 'en' ? 'Sources' : 'Sources' ?></h2>
                <ul>
                    <?php foreach ($route['sources'] as $source): ?>
                        <li><a href="<?= e($source[1]) ?>" target="_blank" rel="noopener noreferrer"><?= e($source[0]) ?></a></li>
                    <?php endforeach; ?>
                </ul>
            </section>
        <?php else: ?>
            <div class="grid">
                <div class="panel">
                    <h3>Spécialités culinaires</h3>
                    <ul>
                        <?php foreach (explode(',', $circuit['specialties']) as $specialty): ?>
                            <li><?= e(trim($specialty)) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
                <div class="panel">
                    <h3>Points de rendez-vous</h3>
                    <ul>
                        <?php foreach (explode(',', $circuit['points']) as $point): ?>
                            <li><?= e(trim($point)) ?></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            </div>
        <?php endif; ?>
    </section>
</body>
</html>
