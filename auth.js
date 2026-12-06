(() => {
    const accountStorageKey = "comicVerseAccounts";
    const sessionStorageKey = "comicVerseSignedInUser";
    const testUsername = "12345";
    const testPassword = "123";
    const passwordIterations = 120000;
    const encoder = new TextEncoder();

    document.querySelectorAll('a[href="login.html"]').forEach(link => {
        link.addEventListener("click", () => {
            alert("tk: 12345    ,mk:123");
        });
    });

    const bytesToHex = bytes => Array.from(bytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

    const hexToBytes = hex => {
        const bytes = new Uint8Array(hex.length / 2);
        for (let index = 0; index < bytes.length; index += 1) {
            bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
        }
        return bytes;
    };

    const derivePasswordHash = async (password, salt) => {
        const keyMaterial = await window.crypto.subtle.importKey(
            "raw",
            encoder.encode(password),
            "PBKDF2",
            false,
            ["deriveBits"]
        );
        const hash = await window.crypto.subtle.deriveBits({
            name: "PBKDF2",
            salt,
            iterations: passwordIterations,
            hash: "SHA-256"
        }, keyMaterial, 256);
        return bytesToHex(new Uint8Array(hash));
    };

    const readAccounts = () => {
        let rawValue;
        try {
            rawValue = window.localStorage.getItem(accountStorageKey);
        } catch (error) {
            if (error instanceof DOMException) {
                return { accounts: null, error: "Không thể truy cập dữ liệu tài khoản trên trình duyệt này." };
            }
            throw error;
        }

        if (!rawValue) {
            return { accounts: [] };
        }

        let parsed;
        try {
            parsed = JSON.parse(rawValue);
        } catch (error) {
            if (error instanceof SyntaxError) {
                return { accounts: null, error: "Dữ liệu tài khoản bị lỗi." };
            }
            throw error;
        }

        if (!Array.isArray(parsed)) {
            return { accounts: null, error: "Dữ liệu tài khoản không hợp lệ." };
        }

        const accounts = parsed.filter(account => account
            && typeof account.email === "string"
            && typeof account.salt === "string"
            && /^[0-9a-f]{32}$/i.test(account.salt)
            && typeof account.passwordHash === "string"
            && /^[0-9a-f]{64}$/i.test(account.passwordHash));

        if (accounts.length !== parsed.length) {
            return { accounts: null, error: "Dữ liệu tài khoản không hợp lệ." };
        }
        return { accounts };
    };

    const saveAccounts = accounts => {
        try {
            window.localStorage.setItem(accountStorageKey, JSON.stringify(accounts));
            return "";
        } catch (error) {
            if (error instanceof DOMException) {
                return "Không thể lưu tài khoản trên trình duyệt này.";
            }
            throw error;
        }
    };

    const saveSession = username => {
        try {
            window.sessionStorage.setItem(sessionStorageKey, username);
            return "";
        } catch (error) {
            if (error instanceof DOMException) {
                return "Không thể duy trì trạng thái đăng nhập trong trình duyệt này.";
            }
            throw error;
        }
    };

    document.querySelectorAll("[data-auth-form]").forEach(form => {
        const statusMessage = document.querySelector("#auth-status");
        const mode = form.dataset.authMode;
        const passwordInput = form.querySelector("#password");
        const passwordConfirmation = form.querySelector("#password-confirmation");

        if (passwordInput && passwordConfirmation) {
            const validatePasswordConfirmation = () => {
                passwordConfirmation.setCustomValidity(
                    passwordConfirmation.value && passwordConfirmation.value !== passwordInput.value
                        ? "Mật khẩu xác nhận không khớp."
                        : ""
                );
            };
            passwordInput.addEventListener("input", validatePasswordConfirmation);
            passwordConfirmation.addEventListener("input", validatePasswordConfirmation);
        }

        form.addEventListener("submit", async event => {
            event.preventDefault();
            if (!statusMessage) {
                return;
            }
            statusMessage.textContent = "";

            const identifier = mode === "login"
                ? form.querySelector("#username").value.trim()
                : form.querySelector("#email").value.trim().toLowerCase();
            const password = passwordInput ? passwordInput.value : "";

            try {
                if (mode === "login") {
                    if (identifier === testUsername && password === testPassword) {
                        const sessionError = saveSession(testUsername);
                        if (sessionError) {
                            statusMessage.textContent = sessionError;
                            return;
                        }
                        statusMessage.textContent = "Đăng nhập thành công.";
                        window.location.href = "index.html";
                        return;
                    }

                    if (!window.crypto || !window.crypto.subtle) {
                        statusMessage.textContent = "Trình duyệt này không hỗ trợ thao tác mật khẩu.";
                        return;
                    }

                    const accountResult = readAccounts();
                    if (accountResult.error) {
                        statusMessage.textContent = accountResult.error;
                        return;
                    }
                    const email = identifier.toLowerCase();
                    const account = accountResult.accounts.find(item => item.email === email);
                    if (!account) {
                        statusMessage.textContent = "Tài khoản hoặc mật khẩu không chính xác.";
                        return;
                    }

                    const passwordHash = await derivePasswordHash(password, hexToBytes(account.salt));
                    if (passwordHash !== account.passwordHash) {
                        statusMessage.textContent = "Tài khoản hoặc mật khẩu không chính xác.";
                        return;
                    }

                    const sessionError = saveSession(email);
                    if (sessionError) {
                        statusMessage.textContent = sessionError;
                        return;
                    }
                    statusMessage.textContent = "Đăng nhập thành công.";
                    window.location.href = "index.html";
                    return;
                }

                if (!window.crypto || !window.crypto.subtle) {
                    statusMessage.textContent = "Trình duyệt này không hỗ trợ thao tác mật khẩu.";
                    return;
                }

                const accountResult = readAccounts();
                if (accountResult.error) {
                    statusMessage.textContent = accountResult.error;
                    return;
                }

                const email = identifier;
                const accountIndex = accountResult.accounts.findIndex(item => item.email === email);
                if (mode === "signup") {
                    if (accountIndex !== -1) {
                        statusMessage.textContent = "Email này đã được đăng ký.";
                        return;
                    }

                    const salt = window.crypto.getRandomValues(new Uint8Array(16));
                    const passwordHash = await derivePasswordHash(password, salt);
                    const saveError = saveAccounts([
                        ...accountResult.accounts,
                        { email, salt: bytesToHex(salt), passwordHash }
                    ]);
                    statusMessage.textContent = saveError || "Tạo tài khoản thành công. Bạn có thể đăng nhập.";
                    return;
                }

                if (mode === "reset") {
                    if (accountIndex === -1) {
                        statusMessage.textContent = "Không tìm thấy tài khoản với email này trên trình duyệt.";
                        return;
                    }

                    const salt = window.crypto.getRandomValues(new Uint8Array(16));
                    const nextAccounts = accountResult.accounts.slice();
                    nextAccounts[accountIndex] = {
                        email,
                        salt: bytesToHex(salt),
                        passwordHash: await derivePasswordHash(password, salt)
                    };
                    const saveError = saveAccounts(nextAccounts);
                    if (saveError) {
                        statusMessage.textContent = saveError;
                        return;
                    }

                    if (window.sessionStorage.getItem(sessionStorageKey) === email) {
                        window.sessionStorage.removeItem(sessionStorageKey);
                    }
                    statusMessage.textContent = "Mật khẩu đã được cập nhật. Hãy đăng nhập lại.";
                }
            } catch (error) {
                if (error instanceof DOMException) {
                    statusMessage.textContent = "Không thể hoàn tất thao tác tài khoản trong trình duyệt này.";
                    return;
                }
                throw error;
            }
        });
    });
})();
