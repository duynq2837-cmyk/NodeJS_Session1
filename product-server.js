const http = require("node:http");

const PORT = 3000;

const products = [
    {
        id: 1,
        name: "Laptop",
        price: 15000000,
        category: "electronics"
    },
    {
        id: 2,
        name: "Mouse",
        price: 250000,
        category: "electronics"
    },
    {
        id: 3,
        name: "Keyboard",
        price: 850000,
        category: "electronics"
    },
    {
        id: 4,
        name: "T-Shirt",
        price: 200000,
        category: "fashion"
    },
    {
        id: 5,
        name: "JavaScript Book",
        price: 350000,
        category: "books"
    }
];

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
}

function getProducts(url, res) {
    const category = url.searchParams.get("category");
    const maxPrice = url.searchParams.get("maxPrice");

    let result = [...products];

    if (category !== null) {
        if (category.trim() === "") {
            return sendJSON(res, 400, {
                message: "Category không được để trống"
            });
        }

        result = result.filter(function (product) {
            return product.category.toLowerCase() ===
                category.trim().toLowerCase();
        });
    }

    if (maxPrice !== null) {
        const price = Number(maxPrice);

        if (
            maxPrice.trim() === "" ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            return sendJSON(res, 400, {
                message: "MaxPrice không hợp lệ"
            });
        }

        result = result.filter(function (product) {
            return product.price <= price;
        });
    }

    return sendJSON(res, 200, result);
}

function getProductById(id, res) {
    const productId = Number(id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
        return sendJSON(res, 400, {
            message: "ID không hợp lệ"
        });
    }

    const product = products.find(function (product) {
        return product.id === productId;
    });

    if (!product) {
        return sendJSON(res, 404, {
            message: "Không tìm thấy sản phẩm"
        });
    }

    return sendJSON(res, 200, product);
}

function getStats(res) {
    const totalProducts = products.length;

    let totalValue = 0;
    let averagePrice = 0;

    for (const product of products) {
        totalValue += product.price;
    }

    if (totalProducts > 0) {
        averagePrice = totalValue / totalProducts;
    }

    return sendJSON(res, 200, {
        totalProducts: totalProducts,
        totalValue: totalValue,
        averagePrice: averagePrice
    });
}

const server = http.createServer(function (req, res) {
    const url = new URL(req.url, "http://localhost:3000");

    const pathname = url.pathname;
    const method = req.method;

    const productRoute = pathname.match(/^\/products\/([^/]+)$/);

    if (pathname === "/products") {
        if (method === "GET") {
            return getProducts(url, res);
        }
    } else if (productRoute) {
        if (method === "GET") {
            const id = productRoute[1];

            return getProductById(id, res);
        }
    } else if (pathname === "/stats") {
        if (method === "GET") {
            return getStats(res);
        }
    } else {
        return sendJSON(res, 404, {
            message: "Route không tồn tại"
        });
    }

    res.setHeader("Allow", "GET");

    return sendJSON(res, 405, {
        message: "Phương thức không được hỗ trợ"
    });
});

server.listen(PORT, function () {
    console.log("Product Server đang chạy tại:");
    console.log("http://localhost:" + PORT);
});