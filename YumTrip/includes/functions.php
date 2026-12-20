<?php
require_once __DIR__ . '/../database.php';

function require_login(): void
{
    if (!is_logged_in()) {
        redirect(app_url('connexion.php'));
    }
}

function require_admin(): void
{
    require_login();
    $user = current_user();

    if (!$user || (int) $user['is_admin'] !== 1) {
        redirect(app_url('index.php'));
    }
}

function register_user(PDO $pdo, array $data): array
{
    $fullname = trim((string) $data['fullname']);
    $email = strtolower(trim((string) $data['email']));
    $password = (string) $data['password'];
    $phone = trim((string) ($data['phone'] ?? ''));
    $city = trim((string) ($data['city'] ?? ''));

    if ($fullname === '' || $email === '' || $password === '') {
        throw new InvalidArgumentException('Veuillez renseigner tous les champs obligatoires.');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new InvalidArgumentException('L’adresse e-mail est invalide.');
    }

    if (strlen($password) < 6) {
        throw new InvalidArgumentException('Le mot de passe doit contenir au moins 6 caractères.');
    }

    $exists = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $exists->execute([':email' => $email]);
    if ($exists->fetch()) {
        throw new InvalidArgumentException('Un compte existe déjà pour cet e-mail.');
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO users (fullname, email, password, phone, city) VALUES (:fullname, :email, :password, :phone, :city)');
    $stmt->execute([
        ':fullname' => $fullname,
        ':email' => $email,
        ':password' => $hash,
        ':phone' => $phone,
        ':city' => $city,
    ]);

    $userId = (int) $pdo->lastInsertId();
    return ['id' => $userId, 'fullname' => $fullname, 'email' => $email];
}

function login_user(PDO $pdo, string $email, string $password): array
{
    $email = strtolower(trim($email));
    $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        throw new InvalidArgumentException('Identifiants incorrects.');
    }

    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['user_fullname'] = $user['fullname'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_is_admin'] = (int) $user['is_admin'];

    return $user;
}

function create_order(PDO $pdo, int $userId, int $circuitId, int $quantity = 1): array
{
    $circuit = $pdo->prepare('SELECT * FROM circuits WHERE id = :id LIMIT 1');
    $circuit->execute([':id' => $circuitId]);
    $item = $circuit->fetch();

    if (!$item) {
        throw new InvalidArgumentException('Circuit introuvable.');
    }

    if ((int) ($item['is_public'] ?? 0) !== 1) {
        throw new InvalidArgumentException('Ce circuit n’est plus disponible à la réservation.');
    }

    if ((int) ($item['price_defined'] ?? 1) !== 1 || (float) $item['price'] <= 0) {
        throw new InvalidArgumentException('Le tarif de ce circuit est à définir ; la réservation en ligne n’est pas disponible.');
    }
    if ($quantity < 1) {
        throw new InvalidArgumentException('La quantité demandée est invalide.');
    }

    $total = (float) $item['price'] * $quantity;
    $stmt = $pdo->prepare('INSERT INTO orders (user_id, circuit_id, quantity, total, status) VALUES (:user_id, :circuit_id, :quantity, :total, :status)');
    $stmt->execute([
        ':user_id' => $userId,
        ':circuit_id' => $circuitId,
        ':quantity' => $quantity,
        ':total' => $total,
        ':status' => 'en attente',
    ]);

    return ['order_id' => (int) $pdo->lastInsertId(), 'total' => $total];
}

function add_to_cart(PDO $pdo, int $circuitId): void
{
    $stmt = $pdo->prepare('SELECT price, price_defined, is_public FROM circuits WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $circuitId]);
    $circuit = $stmt->fetch();
    if (!$circuit) {
        throw new InvalidArgumentException('Circuit introuvable.');
    }
    if ((int) ($circuit['is_public'] ?? 0) !== 1) {
        throw new InvalidArgumentException('Ce circuit n’est plus disponible et ne peut pas être ajouté au panier.');
    }
    if ((int) ($circuit['price_defined'] ?? 1) !== 1 || (float) $circuit['price'] <= 0) {
        throw new InvalidArgumentException('Le tarif de ce circuit est à définir ; il ne peut pas être ajouté au panier.');
    }

    if (!isset($_SESSION['cart'])) {
        $_SESSION['cart'] = [];
    }

    if (!isset($_SESSION['cart'][$circuitId])) {
        $_SESSION['cart'][$circuitId] = 0;
    }

    $_SESSION['cart'][$circuitId]++;
}

function remove_from_cart($circuitId): void
{
    $key = (string) $circuitId;
    if (isset($_SESSION['cart'][$key])) {
        unset($_SESSION['cart'][$key]);
    }
}

function clear_cart(): void
{
    $_SESSION['cart'] = [];
}

function get_cart_items(PDO $pdo): array
{
    if (empty($_SESSION['cart']) || !is_array($_SESSION['cart'])) {
        return [];
    }

    $ids = [];
    foreach (array_keys($_SESSION['cart']) as $key) {
        $id = cart_session_id($key);
        if ($id !== null) {
            $ids[$id] = $id;
        }
    }
    if ($ids === []) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare('SELECT * FROM circuits WHERE id IN (' . $placeholders . ')');
    $stmt->execute(array_values($ids));
    $circuits = $stmt->fetchAll();

    $items = [];
    foreach ($circuits as $circuit) {
        if ((int) ($circuit['is_public'] ?? 0) !== 1
            || (int) ($circuit['price_defined'] ?? 1) !== 1
            || (float) $circuit['price'] <= 0) {
            continue;
        }
        $id = (int) $circuit['id'];
        $quantity = isset($_SESSION['cart'][$id]) ? (int) $_SESSION['cart'][$id] : 0;
        if ($quantity <= 0) {
            continue;
        }

        $items[] = [
            'id' => $id,
            'name' => $circuit['name'],
            'price' => (float) $circuit['price'],
            'quantity' => $quantity,
            'total' => (float) $circuit['price'] * $quantity,
            'image' => $circuit['image'],
        ];
    }

    return $items;
}

/**
 * Returns session entries that cannot be purchased, so an old cart can be
 * explained and cleaned up without silently deleting its contents.
 */
function get_unavailable_cart_items(PDO $pdo): array
{
    if (empty($_SESSION['cart']) || !is_array($_SESSION['cart'])) {
        return [];
    }

    $ids = [];
    foreach (array_keys($_SESSION['cart']) as $key) {
        $id = cart_session_id($key);
        if ($id !== null) {
            $ids[$id] = $id;
        }
    }

    $circuitsById = [];
    if ($ids !== []) {
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $stmt = $pdo->prepare('SELECT id, name, is_public, price, price_defined FROM circuits WHERE id IN (' . $placeholders . ')');
        $stmt->execute(array_values($ids));
        foreach ($stmt->fetchAll() as $circuit) {
            $circuitsById[(int) $circuit['id']] = $circuit;
        }
    }

    $unavailable = [];
    foreach ($_SESSION['cart'] as $key => $quantity) {
        $id = cart_session_id($key);
        $validQuantity = (is_int($quantity) || (is_string($quantity) && ctype_digit($quantity)))
            && (int) $quantity > 0;
        $circuit = $id !== null ? ($circuitsById[$id] ?? null) : null;
        $purchasable = $validQuantity && $circuit
            && (int) ($circuit['is_public'] ?? 0) === 1
            && (int) ($circuit['price_defined'] ?? 1) === 1
            && (float) $circuit['price'] > 0;

        if (!$purchasable) {
            $unavailable[] = [
                'key' => (string) $key,
                'label' => $circuit ? $circuit['name'] : 'Circuit indisponible',
            ];
        }
    }

    return $unavailable;
}

/**
 * Accept only positive, canonical integer keys from the session cart.
 */
function cart_session_id($key): ?int
{
    $value = (string) $key;
    if ($value === '' || !ctype_digit($value)) {
        return null;
    }

    $normalized = ltrim($value, '0');
    if ($normalized === '' || $value !== $normalized || strlen($normalized) > strlen((string) PHP_INT_MAX)) {
        return null;
    }
    $id = (int) $normalized;

    return $id > 0 && (string) $id === $normalized ? $id : null;
}

function get_cart_total(PDO $pdo): float
{
    $total = 0.0;
    foreach (get_cart_items($pdo) as $item) {
        $total += (float) $item['total'];
    }

    return $total;
}

function checkout_cart(PDO $pdo, int $userId): array
{
    if (empty($_SESSION['cart']) || !is_array($_SESSION['cart'])) {
        throw new InvalidArgumentException('Votre panier est vide.');
    }

    // Validate every raw session entry before inserting any order. Legacy or
    // forged cart contents must never be silently skipped during checkout.
    $cart = [];
    foreach ($_SESSION['cart'] as $key => $quantity) {
        $id = cart_session_id($key);
        $validQuantity = (is_int($quantity) || (is_string($quantity) && ctype_digit($quantity)))
            && (int) $quantity > 0;
        if ($id === null || !$validQuantity) {
            throw new InvalidArgumentException('Un article de votre ancien panier n’est pas achetable. Retirez-le avant de valider la commande.');
        }
        $cart[$id] = (int) $quantity;
    }

    $pdo->beginTransaction();
    try {
        $ids = array_keys($cart);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $check = $pdo->prepare('SELECT id, price, price_defined, is_public FROM circuits WHERE id IN (' . $placeholders . ')');
        $check->execute($ids);
        $circuitsById = [];
        foreach ($check->fetchAll() as $circuit) {
            $circuitsById[(int) $circuit['id']] = $circuit;
        }

        foreach ($cart as $id => $quantity) {
            $circuit = $circuitsById[$id] ?? null;
            if (!$circuit
                || (int) ($circuit['is_public'] ?? 0) !== 1
                || (int) ($circuit['price_defined'] ?? 1) !== 1
                || (float) $circuit['price'] <= 0) {
                throw new InvalidArgumentException('Un article de votre panier est masqué, introuvable ou sans tarif valide. Aucune commande n’a été créée ; retirez cet article pour continuer.');
            }
        }

        $orders = [];
        foreach ($cart as $id => $quantity) {
            $orders[] = create_order($pdo, $userId, $id, $quantity);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }

    clear_cart();
    return $orders;
}

