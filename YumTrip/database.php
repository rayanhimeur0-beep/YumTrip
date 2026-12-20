<?php
require_once __DIR__ . '/config.php';

function add_sqlite_column_if_missing(PDO $pdo, string $table, string $column, string $definition): void
{
    $columns = $pdo->query('PRAGMA table_info(' . $table . ')')->fetchAll();
    foreach ($columns as $existingColumn) {
        if ($existingColumn['name'] === $column) {
            return;
        }
    }

    $pdo->exec('ALTER TABLE ' . $table . ' ADD COLUMN ' . $column . ' ' . $definition);
}

function db_connect(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $directory = dirname(DB_PATH);
    if (!is_dir($directory)) {
        mkdir($directory, 0777, true);
    }

    $pdo = new PDO('sqlite:' . DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            phone TEXT,
            city TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            is_admin INTEGER DEFAULT 0
        )"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS circuits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            slug TEXT NOT NULL UNIQUE,
            description TEXT NOT NULL,
            duration TEXT NOT NULL,
            price REAL NOT NULL,
            difficulty TEXT NOT NULL,
            specialties TEXT NOT NULL,
            start_point TEXT NOT NULL,
            points TEXT NOT NULL,
            image TEXT NOT NULL,
            is_public INTEGER NOT NULL DEFAULT 1,
            price_defined INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )"
    );

    // Additive, idempotent migrations preserve existing circuits and order history.
    add_sqlite_column_if_missing($pdo, 'circuits', 'is_public', 'INTEGER NOT NULL DEFAULT 1');
    add_sqlite_column_if_missing($pdo, 'circuits', 'price_defined', 'INTEGER NOT NULL DEFAULT 1');

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            circuit_id INTEGER NOT NULL,
            quantity INTEGER DEFAULT 1,
            total REAL NOT NULL,
            status TEXT DEFAULT 'en attente',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(circuit_id) REFERENCES circuits(id)
        )"
    );

    // Keep the original three sample offers for order/history references, but remove them
    // from public listings. Never delete or rewrite their prices or associated orders.
    $pdo->exec("UPDATE circuits SET is_public = 0 WHERE slug IN ('riviere-gourmande', 'coeur-historique-nice', 'nice-en-lumiere')");

    $circuits = [
        [
            'name' => 'Des ruelles au port',
            'slug' => 'ruelles-au-port',
            'description' => 'Un itinéraire autonome entre les places, ruelles et façades du Vieux-Nice, jusqu’au Port Lympia.',
            'duration' => '2 h–2 h 45 · 2,7–3,2 km (estimations)',
            'price' => 0,
            'price_defined' => 0,
            'difficulty' => 'Modérée',
            'specialties' => 'Aucune dégustation ni repas inclus',
            'start_point' => 'Place Masséna',
            'points' => 'Place Masséna, Opéra Nice Côte d’Azur, Cours Saleya, Cathédrale Sainte-Réparate, Palais Lascaris, Place Garibaldi, Port Lympia',
            'image' => 'image1.webp',
        ],
        [
            'name' => 'Nice, ville de villégiature d’hiver',
            'slug' => 'ville-villegiature-hiver',
            'description' => 'Un parcours autonome sur les traces de la villégiature hivernale, de la Villa Masséna au Jardin Albert 1er.',
            'duration' => '1 h 15–2 h · 1,5–2 km (estimations, hors visite intérieure)',
            'price' => 0,
            'price_defined' => 0,
            'difficulty' => 'Faible à modérée',
            'specialties' => 'Aucune dégustation incluse',
            'start_point' => 'Villa Masséna',
            'points' => 'Villa Masséna, Promenade des Anglais, façade du Negresco, Jardin Albert 1er',
            'image' => 'image1.webp',
        ],
    ];

    $insertSql = 'INSERT OR IGNORE INTO circuits (name, slug, description, duration, price, difficulty, specialties, start_point, points, image, is_public, price_defined) VALUES (:name, :slug, :description, :duration, :price, :difficulty, :specialties, :start_point, :points, :image, 1, :price_defined)';
    $stmt = $pdo->prepare($insertSql);

    foreach ($circuits as $circuit) {
        $stmt->execute($circuit);
    }

    $adminExists = $pdo->query("SELECT COUNT(*) FROM users WHERE email = 'admin@yumtreep.fr'")->fetchColumn();
    if ((int) $adminExists === 0) {
        $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
        $pdo->exec("INSERT INTO users (fullname, email, password, phone, city, is_admin) VALUES ('Administrateur YumTrip', 'admin@yumtreep.fr', '$adminPassword', '0600000000', 'Nice', 1)");
    }

    return $pdo;
}

function get_circuits(PDO $pdo): array
{
    $stmt = $pdo->query('SELECT * FROM circuits WHERE is_public = 1 ORDER BY id ASC');
    return $stmt->fetchAll();
}

function get_circuit_by_slug(PDO $pdo, string $slug): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM circuits WHERE slug = :slug AND is_public = 1 LIMIT 1');
    $stmt->execute([':slug' => $slug]);
    $result = $stmt->fetch();

    return $result ?: null;
}

function get_orders_for_user(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT o.*, c.name AS circuit_name, c.price AS circuit_price
         FROM orders o
         JOIN circuits c ON c.id = o.circuit_id
         WHERE o.user_id = :user_id
         ORDER BY o.created_at DESC'
    );
    $stmt->execute([':user_id' => $userId]);
    return $stmt->fetchAll();
}

function get_all_users(PDO $pdo): array
{
    $stmt = $pdo->query('SELECT * FROM users ORDER BY created_at DESC');
    return $stmt->fetchAll();
}

function get_all_orders(PDO $pdo): array
{
    $stmt = $pdo->prepare(
        'SELECT o.*, u.fullname, c.name AS circuit_name
         FROM orders o
         JOIN users u ON u.id = o.user_id
         JOIN circuits c ON c.id = o.circuit_id
         ORDER BY o.created_at DESC'
    );
    $stmt->execute();
    return $stmt->fetchAll();
}
