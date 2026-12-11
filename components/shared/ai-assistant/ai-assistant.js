class AiAssistant {
    constructor() {
        this.aiAssistant = document.getElementById("ai-assistant");
        this.conversationHistory = [];
        this.isSending = false;
    }

    init() {
        if (!this.aiAssistant) return;
        this.#setChatStart();
        this.#toggleChat();
        this.#resizer();
        this.#keyboard();
        this.#sendMessage();
    }

    #isNearBottom(messages) {
        return messages.scrollHeight - messages.scrollTop - messages.clientHeight <= 20;
    }

    #updateMessages(messages, update, force = false) {
        const shouldScroll = force || this.#isNearBottom(messages);
        update();
        if (shouldScroll) messages.scrollTop = messages.scrollHeight;
    }

    #toggleChat() {
        const bar = this.aiAssistant.querySelector(".ai-assistant-bar");
        const chat = this.aiAssistant.querySelector(".ai-assistant-chat");
        const messages = this.aiAssistant.querySelector(".messages");
        if (!bar || !chat) return;

        const setOpen = isOpen => {
            this.aiAssistant.classList.toggle("is-open", isOpen);
            chat.classList.toggle("open", isOpen);
            chat.inert = !isOpen;
            bar.setAttribute("aria-expanded", String(isOpen));

            if (isOpen && messages) {
                requestAnimationFrame(() => {
                    messages.scrollTop = messages.scrollHeight;
                });
            }
        };

        bar.addEventListener("click", () => {
            setOpen(!chat.classList.contains("open"));
        });

        document.addEventListener("keydown", e => {
            if (e.key === "Escape" && chat.classList.contains("open")) {
                setOpen(false);
                bar.focus();
            }
        });
    }

    #resizer() {
        const textarea = this.aiAssistant.querySelector(".ai-textarea");
        const form = this.aiAssistant.querySelector(".ai-form");
        const button = this.aiAssistant.querySelector(".ai-btn");
        if (!textarea || !form || !button) return;

        textarea.addEventListener("input", () => {
            const isActive = textarea.value.trim().length > 0 && !this.isSending;
            button.classList.toggle("active", isActive);
            button.disabled = !isActive;
            textarea.style.height = "40px";
            const height = Math.min(Math.max(Math.ceil(textarea.scrollHeight / 20) * 20, 40), 100);
            textarea.style.height = `${height}px`;
        });

        form.addEventListener("submit", e => {
            if (!textarea.value.trim() || this.isSending) e.preventDefault();
        });
    }

    #keyboard() {
        const textarea = this.aiAssistant.querySelector(".ai-textarea");
        if (!textarea) return;

        textarea.addEventListener("keydown", e => {
            if (e.key !== "Enter" || e.isComposing) return;

            if (e.ctrlKey) {
                e.preventDefault();
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                textarea.value = textarea.value.substring(0, start) + "\n" + textarea.value.substring(end);
                textarea.selectionStart = start + 1;
                textarea.selectionEnd = start + 1;
                textarea.dispatchEvent(new Event("input", {bubbles: true}));
                return;
            }

            e.preventDefault();
            if (textarea.value.trim() && !this.isSending) textarea.closest("form")?.requestSubmit();
        });
    }

    #sendMessage() {
        const form = this.aiAssistant.querySelector(".ai-form");
        const textarea = this.aiAssistant.querySelector(".ai-textarea");
        const button = this.aiAssistant.querySelector(".ai-btn");
        const messages = this.aiAssistant.querySelector(".messages");
        if (!form || !textarea || !button || !messages) return;

        form.addEventListener("submit", async e => {
            e.preventDefault();
            const message = textarea.value.trim();
            if (!message || this.isSending) return;

            this.isSending = true;
            this.#addMessage(message, "user");
            this.conversationHistory.push({role: "user", parts: [{text: message}]});
            textarea.value = "";
            textarea.style.height = "40px";
            button.classList.remove("active");
            button.disabled = true;

            const assistantMessage = this.#addMessage("", "assistant");
            const assistantContent = assistantMessage.querySelector(".message-text");
            const loading = assistantMessage.querySelector(".message-loading");

            assistantMessage.hidden = true;
            messages.scrollTop = messages.scrollHeight;

            let assistantText = "";
            let buffer = "";
            let hasStarted = false;

            const loadingTimeout = setTimeout(() => {
                if (hasStarted) return;

                this.#updateMessages(messages, () => {
                    assistantMessage.hidden = false;
                    loading.hidden = false;
                });
            }, 1000);

            const stopLoading = () => {
                clearTimeout(loadingTimeout);
                hasStarted = true;

                this.#updateMessages(messages, () => {
                    loading.hidden = true;
                    assistantMessage.hidden = false;
                });
            };

            try {
                const response = await fetch(
                    "https://ai-assistant.carlostcdev.workers.dev",
                    {
                        method: "POST",
                        headers: {"Content-Type": "application/json"},
                        body: JSON.stringify({messages: this.conversationHistory})
                    }
                );

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`${response.status}: ${errorText}`);
                }

                if (!response.body) {
                    throw new Error("The server has not sent a stream.");
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();

                const writeText = async text => {
                    if (!text) return;
                    if (!hasStarted) stopLoading();

                    const words = text.match(/\S+\s*|\s+/g) ?? [];

                    for (const word of words) {
                        assistantText += word;

                        this.#updateMessages(messages, () => {
                            assistantContent.innerHTML = this.#parseMarkdown(assistantText);
                        });

                        if (word.trim()) {
                            await new Promise(resolve => setTimeout(resolve, 60));
                        }
                    }
                };

                const processLine = async line => {
                    if (!line.startsWith("data:")) return;
                    const json = line.slice(5).trim();
                    if (!json || json === "[DONE]") return;

                    let data;

                    try {
                        data = JSON.parse(json);
                    } catch (error) {
                        console.error("Error procesando SSE:", error, json);
                        return;
                    }

                    if (data.error) {
                        throw new Error(data.error.message || "Unknown server error.");
                    }

                    const parts = data.candidates?.[0]?.content?.parts ?? [];
                    const text = parts.filter(part => !part.thought).map(part => part.text ?? "").join("");
                    if (text) await writeText(text);
                };

                try {
                    while (true) {
                        const {value, done} = await reader.read();
                        if (done) break;

                        buffer += decoder.decode(value, {stream: true});

                        const lines = buffer.split("\n");
                        buffer = lines.pop() ?? "";

                        for (const line of lines) {
                            await processLine(line);
                        }
                    }

                    buffer += decoder.decode();

                    for (const line of buffer.split("\n")) {
                        await processLine(line);
                    }
                } finally {
                    reader.releaseLock();
                }

                if (!assistantText.trim()) {
                    throw new Error("The assistant has not sent a response.");
                }

                stopLoading();

                this.#updateMessages(messages, () => {
                    assistantContent.innerHTML = this.#parseMarkdown(assistantText);
                });

                this.conversationHistory.push({role: "model", parts: [{text: assistantText}]});
            } catch (error) {
                stopLoading();
                this.conversationHistory.pop();
                console.error("Error del chatbot:", error);

                this.#updateMessages(messages, () => {
                    assistantContent.innerHTML = this.#parseMarkdown(assistantText ? `${assistantText}\n\nError: ${error.message}` : `Error: ${error.message}`);
                });
            } finally {
                clearTimeout(loadingTimeout);
                this.isSending = false;
                textarea.dispatchEvent(new Event("input", {bubbles: true}));
            }
        });
    }

    #parseMarkdown(text) {
        const tokens = [];

        const store = html => {
            const index = tokens.length;
            tokens.push(html);
            return `\uE000TOKEN${index}\uE001`;
        };

        const createLink = (label, url) => {
            try {
                const parsed = new URL(/^www\./i.test(url) ? `https://${url}` : url);
                if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

                const link = document.createElement("a");
                link.href = parsed.href;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = label;
                return link.outerHTML;
            } catch {
                return null;
            }
        };

        let html = text.replace(/```(?:[a-zA-Z0-9_+#.-]+)?\n?([\s\S]*?)```/g, (_, code) => store(`<pre><code>${this.#escapeHtml(code)}</code></pre>`));

        html = html.replace(/`([^`\n]+)`/g, (_, code) => {
            const link = /^(?:https?:\/\/|www\.)[^\s<>]+$/i.test(code) ? createLink(code, code) : null;
            return store(link ?? `<span class="underlined">${this.#escapeHtml(code)}</span>`);
        });

        html = html.replace(/\[([^\]\r\n]+)\]\(\s*((?:https?:\/\/|www\.)(?:[^\s<>()\uE000\uE001]+|\([^\s<>()]*\))+)\s*\)/gi, (match, label, url) => {
            const link = createLink(label, url);
            return link ? store(link) : match;
        });

        html = html.replace(/<((?:https?:\/\/|www\.)[^\s<>\uE000\uE001]+)>/gi, (match, url) => {
            const link = createLink(url, url);
            return link ? store(link) : match;
        });

        html = html.replace(/\b(?:https?:\/\/|www\.)[^\s<>"'`\uE000\uE001]+/gi, match => {
            let url = match.replace(/[.,!?;:*~]+$/, "");

            while (url.endsWith(")") && (url.match(/\)/g)?.length ?? 0) > (url.match(/\(/g)?.length ?? 0)) {
                url = url.slice(0, -1);
            }

            while (url.endsWith("]") && (url.match(/\]/g)?.length ?? 0) > (url.match(/\[/g)?.length ?? 0)) {
                url = url.slice(0, -1);
            }

            const link = createLink(url, url);
            return link ? store(link) + match.slice(url.length) : match;
        });

        html = this.#escapeHtml(html);
        html = html.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
        html = html.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<i>$1</i>");
        html = html.replace(/~~(.+?)~~/g, "<del>$1</del>");
        html = html.replace(/^### (.+)$/gm, "<h4>$1</h4>");
        html = html.replace(/^## (.+)$/gm, "<h3>$1</h3>");
        html = html.replace(/^# (.+)$/gm, "<h2>$1</h2>");
        html = html.replace(/^[-*] (.+)$/gm, "<li>$1</li>");
        html = html.replace(/(?:<li>.*<\/li>\n?)+/g, match => `<ul>${match.replace(/\n/g, "")}</ul>`);
        html = html.replace(/\n/g, "<br>");
        html = html.replace(/\uE000TOKEN(\d+)\uE001/g, (match, index) => tokens[index] ?? match);
        return html;
    }

    #escapeHtml(text) {
        const element = document.createElement("div");
        element.textContent = text;
        return element.innerHTML;
    }

    #addMessage(text, sender) {
        const messages = this.aiAssistant.querySelector(".messages");
        if (!messages) return null;

        const message = document.createElement("div");
        message.classList.add("message", `message-${sender}`);

        const date = new Date();
        const time = document.createElement("time");
        time.classList.add("message-time");
        time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat(navigator.language, {
            hour: "2-digit",
            minute: "2-digit"
        }).format(date);

        const content = document.createElement("div");
        content.classList.add("message-content");

        if (sender === "assistant") {
            const loading = document.createElement("div");
            loading.classList.add("message-loading");
            loading.setAttribute("role", "status");
            loading.setAttribute("aria-label", "Loading");
            loading.hidden = true;
            content.appendChild(loading);
        }

        const messageText = document.createElement("div");
        messageText.classList.add("message-text");

        if (sender === "assistant") messageText.innerHTML = this.#parseMarkdown(text);
        else messageText.textContent = text;

        content.appendChild(messageText);
        message.appendChild(time);
        message.appendChild(content);

        this.#updateMessages(messages, () => {
            messages.appendChild(message);
        }, sender === "user");

        return message;
    }

    #setChatStart() {
        const messages = this.aiAssistant.querySelector(".messages");
        if (!messages || messages.children.length) return;

        const divider = document.createElement("div");
        divider.classList.add("chat-start");

        const date = new Date();
        const time = document.createElement("time");
        time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat(navigator.language, {
            hour: "2-digit",
            minute: "2-digit"
        }).format(date);

        divider.appendChild(time);
        messages.appendChild(divider);
    }
}

new AiAssistant().init();