const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = 3000;
const FILE = path.join(__dirname, "todos.json");

let todos = [];

if (fs.existsSync(FILE)) {
    todos = JSON.parse(fs.readFileSync(FILE, "utf8"));
}

function saveTodos() {
    fs.writeFileSync(FILE, JSON.stringify(todos, null, 4));
}

if (!fs.existsSync(FILE)) {
    saveTodos();
}

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
}

function readBody(req, callback) {
    let body = "";

    req.setEncoding("utf8");

    req.on("data", function (chunk) {
        body += chunk;
    });

    req.on("end", function () {
        let data;

        try {
            data = JSON.parse(body);
        } catch (error) {
            return callback(null);
        }

        callback(data);
    });
}

function validateTodo(todo) {
    if (!todo || typeof todo !== "object") {
        return false;
    }

    if (typeof todo.title !== "string" || todo.title.trim() === "") {
        return false;
    }

    if (typeof todo.completed !== "boolean") {
        return false;
    }

    const priorities = ["low", "medium", "high"];

    if (!priorities.includes(todo.priority)) {
        return false;
    }

    return true;
}

const server = http.createServer(function (req, res) {
    const url = new URL(req.url, "http://localhost:3000");
    const pathname = url.pathname;
    const method = req.method;

    const route = pathname.match(/^\/todos\/([^/]+)$/);

    if (method === "GET" && pathname === "/todos") {
        const completed = url.searchParams.get("completed");

        if (completed === null) {
            return sendJSON(res, 200, todos);
        }

        if (completed !== "true" && completed !== "false") {
            return sendJSON(res, 400, {
                message: "Completed không hợp lệ"
            });
        }

        const result = todos.filter(function (todo) {
            return String(todo.completed) === completed;
        });

        return sendJSON(res, 200, result);
    }

    if (method === "POST" && pathname === "/todos") {
        return readBody(req, function (body) {
            if (!validateTodo(body)) {
                return sendJSON(res, 400, {
                    message: "Dữ liệu không hợp lệ"
                });
            }

            let newId = 1;

            for (const todo of todos) {
                if (todo.id >= newId) {
                    newId = todo.id + 1;
                }
            }

            const newTodo = {
                id: newId,
                title: body.title.trim(),
                completed: body.completed,
                priority: body.priority
            };

            todos.push(newTodo);
            saveTodos();

            return sendJSON(res, 201, newTodo);
        });
    }

    if (method === "GET" && pathname === "/stats") {
        const total = todos.length;

        const completed = todos.filter(function (todo) {
            return todo.completed === true;
        }).length;

        return sendJSON(res, 200, {
            total: total,
            completed: completed,
            uncompleted: total - completed
        });
    }

    if (route) {
        const id = Number(route[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return sendJSON(res, 400, {
                message: "ID không hợp lệ"
            });
        }

        if (method !== "GET" && method !== "PUT" && method !== "DELETE") {
            res.setHeader("Allow", "GET, PUT, DELETE");

            return sendJSON(res, 405, {
                message: "Phương thức không được hỗ trợ"
            });
        }

        const index = todos.findIndex(function (todo) {
            return todo.id === id;
        });

        if (index === -1) {
            return sendJSON(res, 404, {
                message: "Không tìm thấy công việc"
            });
        }

        if (method === "GET") {
            return sendJSON(res, 200, todos[index]);
        }

        if (method === "PUT") {
            return readBody(req, function (body) {
                if (!validateTodo(body)) {
                    return sendJSON(res, 400, {
                        message: "Dữ liệu không hợp lệ"
                    });
                }

                const currentIndex = todos.findIndex(function (todo) {
                    return todo.id === id;
                });

                if (currentIndex === -1) {
                    return sendJSON(res, 404, {
                        message: "Không tìm thấy công việc"
                    });
                }

                todos[currentIndex].title = body.title.trim();
                todos[currentIndex].completed = body.completed;
                todos[currentIndex].priority = body.priority;

                saveTodos();

                return sendJSON(res, 200, todos[currentIndex]);
            });
        }

        if (method === "DELETE") {
            todos.splice(index, 1);
            saveTodos();

            return sendJSON(res, 200, {
                message: "Xóa công việc thành công"
            });
        }
    }

    if (pathname === "/todos" || pathname === "/stats") {
        if (pathname === "/todos") {
            res.setHeader("Allow", "GET, POST");
        } else {
            res.setHeader("Allow", "GET");
        }

        return sendJSON(res, 405, {
            message: "Phương thức không được hỗ trợ"
        });
    }

    return sendJSON(res, 404, {
        message: "Route không tồn tại"
    });
});

server.listen(PORT, function () {
    console.log("Server đang chạy tại http://localhost:" + PORT);
});