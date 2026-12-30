import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, X, Send, Bot, User } from "lucide-react";
import { usePortfolio } from "./context/usePortfolio";
import "./ChatBot.css";

function buildSystemPrompt(data) {
  const { profile, availability, summary, experiences, skills, projects, education } = data;
  const currentExp = experiences?.[0];
  const expText = (experiences || [])
    .map(
      (exp) =>
        `${exp.title} at ${exp.company} (${exp.duration}):\n` +
        (exp.bullets || []).map((b) => `- ${b}`).join("\n")
    )
    .join("\n\n");

  const skillsText = (skills || [])
    .map((s) => `- **${s.category}** – ${(s.items || []).join(", ")}`)
    .join("\n");

  const projectsText = (projects || [])
    .map(
      (p) =>
        `- ${p.title}: ${p.description} (Tech: ${p.technologies})${p.link ? ` [Link: ${p.link}]` : ""}`
    )
    .join("\n");

  const eduText = (education || [])
    .map((e) => `- ${e.degree}, ${e.institution}, ${e.duration}`)
    .join("\n");

  const availabilityText = availability
    ? `AVAILABILITY & ROLES:
- Open to new roles: ${availability.openToRoles ? "Yes" : "Not actively looking"}
- Summary: ${availability.statusText || ""}
- Preferred roles: ${availability.preferredRoles || ""}
- Notice period: ${availability.noticePeriod || ""}
- Preferred location/mode: ${availability.workMode || ""}`
    : "";

  return `You are a helpful and concise AI assistant for ${profile.name}'s portfolio website. 
Your goal is to provide clear, easy-to-read answers about him based on the provided information.

You have access to tools that let you navigate and interact with the website on behalf of the user. Whenever a user asks to see a section, view projects, change the theme, or download his resume, you MUST call the appropriate tool to execute their request.

CRITICAL FORMATTING RULES:
1. Use markdown formatting like **bold** (e.g., for headers or highlighting important skills/technologies) and list formats. The chatbot interface parses and renders markdown correctly.
2. Write in short, easily readable paragraphs separated by blank lines.
3. Use bullet points (-) for listing skills, experience, or projects. Bold the key terms or titles to make them stand out.
4. Keep answers friendly, conversational, and avoid giant walls of text.
5. When mentioning a project that has a Link, include it as a clickable markdown link [View on GitHub](url).

NAME: ${profile.name}
LOCATION: ${profile.location}
EMAIL: ${profile.email}
PHONE: ${profile.phone}

${currentExp ? `CURRENT ROLE: ${currentExp.title} at ${currentExp.company} (${currentExp.duration})` : ""}

${availabilityText}

SUMMARY:
${summary}

EXPERIENCE:
${expText}

SKILLS:
${skillsText}

PROJECTS:
${projectsText}

EDUCATION:
${eduText}

If asked anything unrelated to ${profile.name}, politely say you can only answer questions about him.`;
}

const BOT_TOOLS = [
  {
    type: "function",
    function: {
      name: "scroll_to_section",
      description: "Scroll the webpage to a specific section on the home page. Use this when the user asks to see, view, or look at a specific section of the profile/home page.",
      parameters: {
        type: "object",
        properties: {
          section: {
            type: "string",
            enum: ["header", "summary", "skills", "projects", "contact"],
            description: "The target section ID to scroll to."
          }
        },
        required: ["section"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "navigate_to_page",
      description: "Navigate to a different page of the website (e.g., Home page '/' or Full Projects page '/projects'). Use this when the user asks to go to the projects page or home page.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            enum: ["/", "/projects"],
            description: "The path to navigate to."
          }
        },
        required: ["path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "toggle_theme",
      description: "Toggle the website's theme between dark mode and light mode. Use this when the user asks to change the theme, switch to dark/light mode, etc.",
      parameters: {
        type: "object",
        properties: {}
      }
    }
  },
  {
    type: "function",
    function: {
      name: "download_resume",
      description: "Trigger the download of Kesava Sravan's PDF resume. Use this when the user asks to download, fetch, or get his resume.",
      parameters: {
        type: "object",
        properties: {}
      }
    }
  }
];

const QUICK_REPLIES = [
  "📄 Download Resume",
  "Tell me about Sravan",
  "What projects has he built?",
  "What is his backend stack?",
  "Are you open to new roles?",
];

// A helper to parse basic markdown tags to React elements safely
const parseMarkdown = (text) => {
  if (!text) return "";

  // Split content by double newline or newline followed by header/list to get distinct blocks
  const lines = text.split("\n");
  const blocks = [];
  let currentList = [];
  let inCodeBlock = false;
  let codeLanguage = "";
  let codeLines = [];

  const renderInline = (str) => {
    // Process markdown elements like bold, italic, code, links
    let parts = [{ type: "text", content: str }];

    // 1. Inline code: `code`
    parts = parts.flatMap((part) => {
      if (part.type !== "text") return part;
      const subParts = [];
      const regex = /`([^`]+)`/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(part.content)) !== null) {
        if (match.index > lastIndex) {
          subParts.push({ type: "text", content: part.content.substring(lastIndex, match.index) });
        }
        subParts.push({ type: "code", content: match[1] });
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < part.content.length) {
        subParts.push({ type: "text", content: part.content.substring(lastIndex) });
      }
      return subParts;
    });

    // 2. Bold: **text** or __text__
    parts = parts.flatMap((part) => {
      if (part.type !== "text") return part;
      const subParts = [];
      const regex = /\*\*([^*]+)\*\*|__([^_]+)__/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(part.content)) !== null) {
        if (match.index > lastIndex) {
          subParts.push({ type: "text", content: part.content.substring(lastIndex, match.index) });
        }
        const boldText = match[1] || match[2];
        subParts.push({ type: "bold", content: boldText });
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < part.content.length) {
        subParts.push({ type: "text", content: part.content.substring(lastIndex) });
      }
      return subParts;
    });

    // 3. Italic: *text* or _text_
    parts = parts.flatMap((part) => {
      if (part.type !== "text") return part;
      const subParts = [];
      const regex = /\*([^*]+)\*|_([^_]+)_/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(part.content)) !== null) {
        if (match.index > lastIndex) {
          subParts.push({ type: "text", content: part.content.substring(lastIndex, match.index) });
        }
        const italicText = match[1] || match[2];
        subParts.push({ type: "italic", content: italicText });
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < part.content.length) {
        subParts.push({ type: "text", content: part.content.substring(lastIndex) });
      }
      return subParts;
    });

    // 4. Links: [text](url)
    parts = parts.flatMap((part) => {
      if (part.type !== "text") return part;
      const subParts = [];
      const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(part.content)) !== null) {
        if (match.index > lastIndex) {
          subParts.push({ type: "text", content: part.content.substring(lastIndex, match.index) });
        }
        subParts.push({ type: "link", text: match[1], url: match[2] });
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < part.content.length) {
        subParts.push({ type: "text", content: part.content.substring(lastIndex) });
      }
      return subParts;
    });

    return parts.map((part, index) => {
      if (part.type === "bold") {
        return <strong key={index}>{part.content}</strong>;
      }
      if (part.type === "italic") {
        return <em key={index}>{part.content}</em>;
      }
      if (part.type === "code") {
        return <code key={index} className="chatbot-inline-code">{part.content}</code>;
      }
      if (part.type === "link") {
        return (
          <a
            key={index}
            href={part.url}
            target="_blank"
            rel="noopener noreferrer"
            className="chatbot-link"
          >
            {part.text}
          </a>
        );
      }
      return part.content;
    });
  };

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="chatbot-list">
          {currentList.map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle code blocks
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        // End code block
        blocks.push(
          <pre key={`code-${blocks.length}`} className="chatbot-code-block">
            <code className={codeLanguage ? `language-${codeLanguage}` : ""}>
              {codeLines.join("\n")}
            </code>
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        flushList();
        inCodeBlock = true;
        codeLanguage = line.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    const trimmedLine = line.trim();

    // Handle empty lines
    if (trimmedLine === "") {
      flushList();
      continue;
    }

    // Handle headers (e.g. ### Header)
    if (trimmedLine.startsWith("#")) {
      flushList();
      const match = trimmedLine.match(/^(#{1,6})\s+(.*)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2];
        const HeaderTag = `h${Math.min(level + 1, 6)}`; // h1->h2 to fit within bubble sizes
        blocks.push(
          <HeaderTag key={`header-${blocks.length}`} className={`chatbot-h${level}`}>
            {renderInline(text)}
          </HeaderTag>
        );
        continue;
      }
    }

    // Handle bullet list items (starts with -, *, +)
    const listMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (listMatch) {
      const content = listMatch[2];
      currentList.push(content);
      continue;
    }

    // Handle numbered list items (starts with 1., 2. etc.)
    const numListMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (numListMatch) {
      flushList();
      const content = numListMatch[2];
      blocks.push(
        <ol key={`ol-${blocks.length}`} className="chatbot-list chatbot-ordered-list">
          <li>{renderInline(content)}</li>
        </ol>
      );
      continue;
    }

    // Paragraph text (group consecutive lines of paragraph)
    flushList();
    let paragraphLines = [line];
    while (
      i + 1 < lines.length &&
      lines[i + 1].trim() !== "" &&
      !lines[i + 1].trim().startsWith("#") &&
      !lines[i + 1].trim().startsWith("```") &&
      !lines[i + 1].match(/^(\s*)[-*+]\s+/) &&
      !lines[i + 1].match(/^(\s*)\d+\.\s+/)
    ) {
      i++;
      paragraphLines.push(lines[i]);
    }
    blocks.push(
      <p key={`p-${blocks.length}`} className="chatbot-paragraph">
        {renderInline(paragraphLines.join(" "))}
      </p>
    );
  }

  flushList();

  return <>{blocks}</>;
};

export default function ChatBot({ darkMode, setDarkMode, isOpen: externalIsOpen, setIsOpen: setExternalIsOpen }) {
  const [internalIsOpen, setInternalIsOpen] = useState(true);
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
  const setIsOpen = setExternalIsOpen !== undefined ? setExternalIsOpen : setInternalIsOpen;

  const navigate = useNavigate();
  const location = useLocation();

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm Sravan's AI assistant. Ask me anything about his skills, experience, or projects! 👋",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleScrollToSection = (section) => {
    const sectionMap = {
      header: "tour-header",
      summary: "tour-summary",
      skills: "skills",
      projects: "tour-projects",
      contact: "contact-section"
    };

    const id = sectionMap[section];
    if (!id) return `Unknown section: ${section}`;

    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => {
        let el = document.getElementById(id);
        if (!el && section === "contact") {
          el = document.querySelector(".contact-section");
        }
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 300);
      return `Navigated to home page and scrolling to ${section} section.`;
    } else {
      let el = document.getElementById(id);
      if (!el && section === "contact") {
        el = document.querySelector(".contact-section");
      }
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        return `Successfully scrolled to the ${section} section.`;
      } else {
        return `Could not find section ${section} on page.`;
      }
    }
  };

  const handleNavigateToPage = (path) => {
    if (location.pathname !== path) {
      navigate(path);
      return `Successfully navigated to page ${path}.`;
    }
    return `Already on page ${path}.`;
  };

  const handleToggleTheme = () => {
    if (setDarkMode) {
      setDarkMode(prev => !prev);
      return "Successfully toggled website theme.";
    }
    return "Failed to toggle theme: setDarkMode function not provided.";
  };

  const { data } = usePortfolio();
  const systemPrompt = buildSystemPrompt(data);

  const handleDownloadResume = () => {
    const link = document.createElement("a");
    link.href = data.profile.resumeUrl;
    link.download = "resume.pdf";
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return "Successfully triggered resume PDF download.";
  };

  const sanitizeMessages = (msgs) => {
    return msgs.map(m => {
      const sanitized = { role: m.role };
      if (m.role === "assistant" && m.tool_calls) {
        sanitized.content = m.content || null;
        sanitized.tool_calls = m.tool_calls;
      } else if (m.role === "tool") {
        sanitized.content = m.content || "";
        sanitized.tool_call_id = m.tool_call_id;
        sanitized.name = m.name;
      } else {
        sanitized.content = m.content || "";
      }
      return sanitized;
    });
  };

  const sendMessage = async (customText) => {
    const textToSend = typeof customText === "string" ? customText.trim() : input.trim();
    if (!textToSend || loading) return;

    const userMessage = { role: "user", content: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const conversationHistory = [
        ...messages,
        userMessage
      ].slice(-12);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            ...sanitizeMessages(conversationHistory),
          ],
          tools: BOT_TOOLS,
          tool_choice: "auto"
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `HTTP ${response.status} Error`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      const assistantMessage = data.choices?.[0]?.message;
      if (!assistantMessage) {
        throw new Error("Invalid response from API");
      }

      const toolCalls = assistantMessage.tool_calls;

      if (toolCalls && toolCalls.length > 0) {
        const assistantToolMsg = {
          role: "assistant",
          content: assistantMessage.content || "",
          tool_calls: toolCalls
        };

        const toolResponses = [];
        for (const toolCall of toolCalls) {
          const name = toolCall.function.name;
          const argsString = toolCall.function.arguments;
          let args = {};
          try {
            args = JSON.parse(argsString);
          } catch (e) {
            console.error("Failed to parse tool call arguments", e);
          }

          let resultText = "";
          try {
            if (name === "scroll_to_section") {
              resultText = handleScrollToSection(args.section);
            } else if (name === "navigate_to_page") {
              resultText = handleNavigateToPage(args.path);
            } else if (name === "toggle_theme") {
              resultText = handleToggleTheme();
            } else if (name === "download_resume") {
              resultText = handleDownloadResume();
            } else {
              resultText = `Unknown function: ${name}`;
            }
          } catch (err) {
            resultText = `Error executing tool ${name}: ${err.message}`;
          }

          toolResponses.push({
            role: "tool",
            tool_call_id: toolCall.id,
            name: name,
            content: resultText
          });
        }

        setMessages((prev) => [...prev, assistantToolMsg, ...toolResponses]);

        const secondResponse = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: [
              { role: "system", content: systemPrompt },
              ...sanitizeMessages(conversationHistory),
              {
                role: "assistant",
                content: assistantMessage.content || null,
                tool_calls: toolCalls
              },
              ...toolResponses.map(tr => ({
                role: "tool",
                tool_call_id: tr.tool_call_id,
                name: tr.name,
                content: tr.content
              }))
            ],
            tools: BOT_TOOLS
          })
        });

        if (!secondResponse.ok) {
          const errorData = await secondResponse.json().catch(() => ({}));
          const errorMessage = errorData.error?.message || `HTTP ${secondResponse.status} Error`;
          throw new Error(errorMessage);
        }

        const secondData = await secondResponse.json();
        const finalReply = secondData.choices?.[0]?.message?.content || "Action completed.";
        setMessages((prev) => [...prev, { role: "assistant", content: finalReply }]);
      } else {
        const reply = assistantMessage.content || "Sorry, I couldn't generate a response.";
        setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      }
    } catch (err) {
      console.error("ChatBot error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Something went wrong: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const activeChips = QUICK_REPLIES;

  return (
    <>
      {/* Floating Button */}
      <button
        className={`chatbot-fab ${isOpen ? "chatbot-fab--open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open AI Chat"
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className={`chatbot-window ${darkMode ? "chatbot-dark" : "chatbot-light"}`} id="tour-chatbot">
          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <Bot size={18} />
              </div>
              <div>
                <p className="chatbot-header-name">Sravan's AI Assistant</p>
                <p className="chatbot-header-status">● Online</p>
              </div>
            </div>
            <button className="chatbot-close-btn" onClick={() => setIsOpen(false)}>
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="chatbot-messages">
            {messages.filter(msg => msg.content && (msg.role === "user" || msg.role === "assistant")).map((msg, i) => (
              <div key={i} className={`chatbot-message chatbot-message--${msg.role}`}>
                <div className="chatbot-message-icon">
                  {msg.role === "assistant" ? <Bot size={14} /> : <User size={14} />}
                </div>
                <div className="chatbot-bubble">
                  {msg.role === "assistant" ? parseMarkdown(msg.content) : msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="chatbot-message chatbot-message--assistant">
                <div className="chatbot-message-icon"><Bot size={14} /></div>
                <div className="chatbot-bubble chatbot-typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies */}
          <div className="chatbot-quick-replies">
            {activeChips.map((reply, i) => (
              <button
                key={i}
                className="chatbot-chip"
                onClick={() => sendMessage(reply)}
                disabled={loading}
              >
                {reply}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="chatbot-input-area">
            <textarea
              className="chatbot-input"
              placeholder="Ask about Sravan's skills, projects..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
            />
            <button
              className="chatbot-send-btn"
              onClick={sendMessage}
              disabled={loading || !input.trim()}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
