import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

const AppPage = () => {
  const navigate = useNavigate();

  
  const [currentFile, setCurrentFile] = useState(null);
  const [history, setHistory] = useState([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isPlansOpen, setIsPlansOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("гость");
  const [subscription, setSubscription] = useState({
    plan: "Free",
    expires: "Без срока действия",
  });
  const [outputText, setOutputText] = useState("Загрузите файл и нажмите «Анализировать».");
  const [resultVisible, setResultVisible] = useState(false);
  const [verdict, setVerdict] = useState({ badge: "—", text: "—", details: "" });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("photo");

  
  const fileInputRef = useRef(null);

  
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const csrfToken = getCsrfToken();
        const response = await fetch('/api/auth/user', {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': csrfToken,
          },
        });

        if (response.ok) {
          const userData = await response.json();
          setUserEmail(userData.name || userData.email); 
          localStorage.setItem('zorg_user_email', userData.email);
        } else {
          setUserEmail("гость");
        }
        const h = JSON.parse(localStorage.getItem("zorg_history") || "[]");
        setHistory(h);
      } catch (err) {
        console.error("Ошибка загрузки пользователя:", err);
        setUserEmail("гость");
      }
    };

    fetchUser();
  }, [navigate]);

  
  const loadUser = () => {
    const email = localStorage.getItem("zorg_user_email") || "гость";
    const sub = JSON.parse(localStorage.getItem("zorg_subscription") || "null");

    setUserEmail(email);
    if (sub) {
      setSubscription({
        plan: sub.plan,
        expires: "Действует до: " + new Date(sub.expires).toLocaleDateString(),
      });
    } else {
      setSubscription({ plan: "Free", expires: "Без срока действия" });
    }
  };

  const humanFileSize = (bytes) => {
    const thresh = 1024;
    if (Math.abs(bytes) < thresh) return bytes + " B";
    const units = ["KB", "MB", "GB"];
    let u = -1;
    do {
      bytes /= thresh;
      ++u;
    } while (Math.abs(bytes) >= thresh && u < units.length - 1);
    return bytes.toFixed(1) + " " + units[u];
  };

  const handleFile = (file) => {
    if (!file) return;
    setCurrentFile(file);
    setOutputText(`Файл загружен — ${file.name} (${humanFileSize(file.size)})`);
    setResultVisible(false);
  };

  const analyzeFile = async () => {
    if (!currentFile) {
      setOutputText("Пожалуйста, загрузите файл.");
      return;
    }

    setIsAnalyzing(true);
    setOutputText("Анализ... (эмуляция API)");
    
    await new Promise((r) => setTimeout(r, 2000));

    const fake = {
      verdict: Math.random() > 0.6 ? "Подозрительно" : "Скорее оригинал",
      confidence: Math.floor(60 + Math.random() * 35),
      details: {
        compressionArtifacts: Math.random() > 0.5,
        noiseMismatch: Math.random() > 0.6,
        metadataConsistency: Math.random() > 0.7,
        digitalFingerprint: Math.random() > 0.4,
      },
    };

    setVerdict({
      badge: fake.confidence + "%",
      text: fake.verdict,
      details: `
        <div style="color:var(--muted)">Файл: <strong>${currentFile.name}</strong></div>
        <div style="margin-top:12px;color:var(--muted)">Детали анализа:</div>
        <ul style="color:var(--muted);padding-left:18px;margin-top:6px">
          <li>Артефакты сжатия: ${fake.details.compressionArtifacts ? "обнаружены" : "не обнаружены"}</li>
          <li>Несоответствие шума: ${fake.details.noiseMismatch ? "обнаружено" : "не обнаружено"}</li>
          <li>Целостность метаданных: ${fake.details.metadataConsistency ? "сохранена" : "нарушена"}</li>
          <li>Цифровой отпечаток: ${fake.details.digitalFingerprint ? "изменен" : "оригинальный"}</li>
        </ul>
      `
    });
    setResultVisible(true);
    setIsAnalyzing(false);

    const hist = JSON.parse(localStorage.getItem("zorg_history") || "[]");
    hist.unshift({
      file: currentFile.name,
      verdict: fake.verdict,
      confidence: fake.confidence,
      time: new Date().toISOString(),
    });
    localStorage.setItem("zorg_history", JSON.stringify(hist.slice(0, 50)));
    setHistory(hist.slice(0, 50));
  };

  const getCsrfToken = () => {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  };


  const handleLogout = async () => {
    localStorage.removeItem("zorg_user_email");
    localStorage.removeItem("zorg_subscription");

    try {
      const csrfToken = getCsrfToken();
      const response = await fetch('api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-XSRF-TOKEN': csrfToken,
        },
      });

      if (!response.ok) {
        console.warn('Не удалось выйти из аккаунта на сервере');
      }
    } catch (err) {
      console.error('Ошибка при выходе:', err);
    }

    navigate('/auth');
  };

  const handleChoosePlan = (plan) => {
    const now = new Date();
    const expires = new Date(now.getTime());
    expires.setMonth(expires.getMonth() + 1);
    const subscription = { plan, expires: expires.toISOString() };
    localStorage.setItem("zorg_subscription", JSON.stringify(subscription));
    loadUser();
    setIsPlansOpen(false);
  };

  const handleExportHistory = () => {
    if (history.length === 0) {
      alert("Нет отчётов для сохранения");
      return;
    }
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "zorg-history.json";
    a.click();
  };

  const handleExportProfile = () => {
    const data = { email: userEmail, subscription, history };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "zorg-profile.json";
    a.click();
  };

  const tabs = [
    { id: "photo", label: "Фото", description: "Манипуляции, ретушь" },
    { id: "video", label: "Видео", description: "Дипфейки, монтаж" },
    { id: "meta", label: "Метаданные", description: "EXIF, изменения" },
    { id: "audio", label: "Аудио", description: "Синтез голоса / дубли" },
  ];

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="app-brand">
          <div className="logo">Z</div>
          <div className="app-brand-text">
            <h1>ЗОРГ — Панель анализа</h1>
            <p>Пользователь: {userEmail}</p>
          </div>
        </div>

        <button 
          className="app-mobile-menu-btn"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Открыть меню"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div className="app-header-actions">
          <button 
            className="app-profile-btn"
            onClick={() => setIsProfileOpen(true)}
            aria-label="Профиль"
          >
            <div className="app-profile-avatar">
              {userEmail[0]?.toUpperCase() || "G"}
            </div>
          </button>
        </div>
      </header>

      {/* Мобильное меню */}
      <div className={`app-mobile-menu ${isMobileMenuOpen ? 'active' : ''}`}>
        <div className="app-mobile-menu-content">
          <div className="app-mobile-profile">
            <div className="app-profile-avatar large">
              {userEmail[0]?.toUpperCase() || "G"}
            </div>
            <div className="app-mobile-profile-info">
              <div className="app-mobile-profile-name">{userEmail}</div>
              <div className="app-mobile-profile-plan">{subscription.plan}</div>
            </div>
          </div>
          
          <nav className="app-mobile-nav">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`app-mobile-nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setIsMobileMenuOpen(false);
                }}
              >
                <span className="app-mobile-nav-label">{tab.label}</span>
                <span className="app-mobile-nav-desc">{tab.description}</span>
              </button>
            ))}
          </nav>

          <div className="app-mobile-actions">
            <button className="btn primary" onClick={() => setIsProfileOpen(true)}>
              Профиль и настройки
            </button>
            <button className="btn ghost" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        </div>
      </div>

      {/* основной контент */}
      <main className="app-main">
        <div className="app-layout">
          {/* Боковая панель */}
          <aside className="app-sidebar">
            <div className="app-sidebar-section">
              <h3 className="app-sidebar-title">Тип проверки</h3>
              <div className="app-tab-list">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    className={`app-tab ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <span className="app-tab-label">{tab.label}</span>
                    <span className="app-tab-desc">{tab.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="app-sidebar-section">
              <h3 className="app-sidebar-title">История проверок</h3>
              <div className="app-history-list">
                {history.length === 0 ? (
                  <div className="app-history-empty">
                    Ваши отчёты появятся здесь после первых анализов
                  </div>
                ) : (
                  history.slice(0, 5).map((item, index) => (
                    <div key={index} className="app-history-item">
                      <div className="app-history-file">{item.file}</div>
                      <div className="app-history-meta">
                        {new Date(item.time).toLocaleString()} • {item.verdict} ({item.confidence}%)
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>

          {/* Основная область содержимого */}
          <section className="app-content">
            <div className="app-content-header">
              <h2 className="app-content-title">
                {tabs.find(tab => tab.id === activeTab)?.label || "Проверка файла"}
              </h2>
              <p className="app-content-subtitle">
                {tabs.find(tab => tab.id === activeTab)?.description || "Выберите файл для анализа"}
              </p>
            </div>

            <div className="app-upload-section">
              <div className="app-upload-container">
                <div
                  className="app-drop-zone"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFile(e.dataTransfer.files[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="app-drop-zone-icon">📁</div>
                  <div className="app-drop-zone-content">
                    <h3>Перетащите файл сюда</h3>
                    <p>Или нажмите для выбора файла</p>
                    <p className="app-drop-zone-hint">
                      Поддерживаются: изображения, видео, аудио • Макс. 200 МБ
                    </p>
                  </div>
                  <button className="btn ghost">Выбрать файл</button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*,audio/*"
                  className="app-file-input"
                  onChange={(e) => handleFile(e.target.files[0])}
                />

                {currentFile && (
                  <div className="app-file-info">
                    <div className="app-file-meta">
                      <strong>{currentFile.name}</strong>
                      <span>{humanFileSize(currentFile.size)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="app-analysis-section">
                <div className="app-analysis-controls">
                  <select className="app-mode-select" aria-label="Режим анализа">
                    <option value="quick">Быстрый анализ</option>
                    <option value="deep">Глубокий анализ</option>
                  </select>
                  
                  <button 
                    className={`btn primary ${isAnalyzing ? 'loading' : ''}`}
                    onClick={analyzeFile}
                    disabled={!currentFile || isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <>
                        <span className="app-spinner"></span>
                        Анализ...
                      </>
                    ) : (
                      'Анализировать'
                    )}
                  </button>
                  
                  <button 
                    className="btn ghost" 
                    onClick={handleExportHistory}
                    disabled={history.length === 0}
                  >
                    Сохранить отчёт
                  </button>
                </div>

                <div className="app-results">
                  <h3 className="app-results-title">Результат анализа</h3>
                  <div className="app-results-content">
                    {!resultVisible ? (
                      <div className="app-results-placeholder">
                        {outputText}
                      </div>
                    ) : (
                      <div className="app-results-card">
                        <div className="app-verdict">
                          <div className="app-verdict-badge">{verdict.badge}</div>
                          <div className="app-verdict-text">{verdict.text}</div>
                        </div>
                        <div 
                          className="app-verdict-details"
                          dangerouslySetInnerHTML={{ __html: verdict.details }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Правая боковая панель */}
          <aside className="app-right-sidebar">
            <div className="app-sidebar-section">
              <h3 className="app-sidebar-title">Параметры проверки</h3>
              
              <div className="app-param-group">
                <label className="app-param-label">Режим анализа</label>
                <select className="app-param-select">
                  <option value="quick">Быстрый</option>
                  <option value="deep">Глубокий</option>
                </select>
              </div>

              <div className="app-param-group">
                <label className="app-param-label">Детализация</label>
                <select className="app-param-select">
                  <option value="basic">Базовая</option>
                  <option value="detailed">Подробная</option>
                  <option value="expert">Экспертная</option>
                </select>
              </div>

              <div className="app-param-group">
                <label className="app-param-label">Формат отчёта</label>
                <select className="app-param-select">
                  <option value="simple">Простой</option>
                  <option value="detailed">Детальный</option>
                  <option value="technical">Технический</option>
                </select>
              </div>
            </div>

            <div className="app-sidebar-section">
              <h3 className="app-sidebar-title">Статистика</h3>
              <div className="app-stats">
                <div className="app-stat-item">
                  <span className="app-stat-value">{history.length}</span>
                  <span className="app-stat-label">Всего проверок</span>
                </div>
                <div className="app-stat-item">
                  <span className="app-stat-value">
                    {history.filter(h => h.verdict.includes('Подозрительно')).length}
                  </span>
                  <span className="app-stat-label">Подозрительных</span>
                </div>
                <div className="app-stat-item">
                  <span className="app-stat-value">
                    {history.length > 0 
                      ? Math.round(history.reduce((acc, h) => acc + h.confidence, 0) / history.length)
                      : 0
                    }%
                  </span>
                  <span className="app-stat-label">Средняя уверенность</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Профиль панель */}
      <div className={`app-profile-panel ${isProfileOpen ? 'open' : ''}`}>
        <div className="app-profile-panel-content">
          <div className="app-profile-header">
            <h3>Профиль пользователя</h3>
            <button 
              className="app-close-btn"
              onClick={() => setIsProfileOpen(false)}
              aria-label="Закрыть"
            >
              ×
            </button>
          </div>

          <div className="app-profile-info">
            <div className="app-profile-avatar large">
              {userEmail[0]?.toUpperCase() || "G"}
            </div>
            <div className="app-profile-details">
              <div className="app-profile-email">{userEmail}</div>
              <div className="app-profile-plan">{subscription.plan}</div>
              <div className="app-profile-expires">{subscription.expires}</div>
            </div>
          </div>

          <div className="app-profile-actions">
            <button 
              className="btn primary"
              onClick={() => {
                setIsProfileOpen(false);
                setIsPlansOpen(true);
              }}
            >
              Сменить тариф
            </button>
            <button className="btn ghost" onClick={handleExportProfile}>
              Экспорт профиля
            </button>
            <button className="btn ghost" onClick={handleLogout}>
              Выйти из аккаунта
            </button>
          </div>
        </div>
      </div>

      {/* Модальные */}
      {isPlansOpen && (
        <div className="app-modal-overlay" onClick={() => setIsPlansOpen(false)}>
          <div className="app-modal" onClick={(e) => e.stopPropagation()}>
            <div className="app-modal-header">
              <h3>Выберите тарифный план</h3>
              <button 
                className="app-close-btn"
                onClick={() => setIsPlansOpen(false)}
                aria-label="Закрыть"
              >
                ×
              </button>
            </div>

            <div className="app-plans-grid">
              <div className="app-plan-card">
                <div className="app-plan-header">
                  <h4>Free</h4>
                  <div className="app-plan-price">0 ₽</div>
                </div>
                <div className="app-plan-description">
                  Для тестирования и ознакомления
                </div>
                <ul className="app-plan-features">
                  <li>До 100 запросов в месяц</li>
                  <li>Базовый анализ файлов</li>
                  <li>Экспорт в JSON</li>
                  <li>Поддержка по email</li>
                </ul>
                <button 
                  className="btn primary"
                  onClick={() => handleChoosePlan("Free")}
                >
                  Выбрать
                </button>
              </div>

              <div className="app-plan-card featured">
                <div className="app-plan-badge">Популярный</div>
                <div className="app-plan-header">
                  <h4>Startup</h4>
                  <div className="app-plan-price">4 990 ₽/мес</div>
                </div>
                <div className="app-plan-description">
                  Для стартапов и команд
                </div>
                <ul className="app-plan-features">
                  <li>До 50 000 запросов в месяц</li>
                  <li>Полный доступ к API</li>
                  <li>Расширенная аналитика</li>
                  <li>Приоритетная поддержка</li>
                </ul>
                <button 
                  className="btn primary"
                  onClick={() => handleChoosePlan("Startup")}
                >
                  Подключить
                </button>
              </div>

              <div className="app-plan-card">
                <div className="app-plan-header">
                  <h4>Enterprise</h4>
                  <div className="app-plan-price">По запросу</div>
                </div>
                <div className="app-plan-description">
                  Индивидуальные условия
                </div>
                <ul className="app-plan-features">
                  <li>On-prem развертывание</li>
                  <li>SLA 99.9% доступности</li>
                  <li>Индивидуальная модель</li>
                  <li>Персональная поддержка 24/7</li>
                </ul>
                <button 
                  className="btn primary"
                  onClick={() => handleChoosePlan("Enterprise")}
                >
                  Связаться
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppPage;