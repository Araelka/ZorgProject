// src/components/MainPage.jsx
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';


const API_ENDPOINT = '';
const API_KEY = '';
const MAX_FILE_SIZE = 200 * 1024 * 1024;

const humanFileSize = (bytes) => {
  const thresh = 1024;
  if (Math.abs(bytes) < thresh) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let u = -1;
  do {
    bytes /= thresh;
    ++u;
  } while (Math.abs(bytes) >= thresh && u < units.length - 1);
  return bytes.toFixed(1) + ' ' + units[u];
};

const escapeHtml = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MainPage = () => {
  const navigate = useNavigate();

  // ссылки
  const fileInputRef = useRef(null);
  const thumbImgRef = useRef(null);
  const thumbVideoRef = useRef(null);
  const dropzoneRef = useRef(null);
  const objectUrlRef = useRef(null);
  const uploadAbortRef = useRef(null);

  // состояние
  const [currentFile, setCurrentFile] = useState(null);
  const [metaText, setMetaText] = useState('Файл не выбран');
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [resultHtml, setResultHtml] = useState('Загрузите файл и нажмите «Анализировать» — в демо будет показано фиктивное резюме.');
  const [error, setError] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

// Обработчик навигации
  useEffect(() => {
    const handler = (e) => {
      const a = e.target.closest('[data-target]');
      if (!a) return;
      e.preventDefault();
      const target = a.getAttribute('data-target');
      if (target === 'try') {
        navigate('/auth');
      } else {
        const el = document.getElementById(target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setIsMobileMenuOpen(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [navigate]);

  // Работа с файлами
  const clearPreviewObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      try { URL.revokeObjectURL(objectUrlRef.current); } catch {}
      objectUrlRef.current = null;
    }
  }, []);

  const loadPreview = useCallback((file) => {
    clearPreviewObjectUrl();
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (thumbImgRef.current) thumbImgRef.current.src = e.target.result;
      };
      reader.readAsDataURL(file);
      if (thumbVideoRef.current) thumbVideoRef.current.src = '';
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      if (thumbVideoRef.current) {
        thumbVideoRef.current.src = url;
        thumbVideoRef.current.load();
      }
      if (thumbImgRef.current) thumbImgRef.current.src = '';
    } else {
      if (thumbImgRef.current) thumbImgRef.current.src = '';
      if (thumbVideoRef.current) thumbVideoRef.current.src = '';
    }
  }, [clearPreviewObjectUrl]);

  const handleFileSelected = useCallback((file) => {
    setError(null);
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setError('Ошибка: размер файла превышает 200 МБ.');
      setMetaText('Файл не выбран');
      return;
    }
    setCurrentFile(file);
    loadPreview(file);
    setMetaText(`${file.name} • ${humanFileSize(file.size)} • ${file.type || '—'}`);
    setProgress(0);
    setLastResult(null);
    setResultHtml('<div style="color:var(--muted)">Готово к анализу. Нажмите «Анализировать».</div>');
  }, [loadPreview]);

  const onFileInputChange = (e) => {
    const f = e.target.files && e.target.files[0];
    handleFileSelected(f);
  };

 // Перетаскивание файлов
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer?.files?.[0];
    handleFileSelected(f);
  };

  const onDragOver = (e) => { 
    e.preventDefault(); 
    setIsDragging(true); 
  };

  const onDragLeave = (e) => { 
    e.preventDefault(); 
    setIsDragging(false); 
  };

  // Анализ
  const fakeProgress = useCallback(() => {
    return new Promise((res) => {
      setProgress(6);
      let p = 6;
      const timer = setInterval(() => {
        p += Math.random() * 12;
        if (p >= 92) {
          p = 92;
          setProgress(Math.floor(p));
          clearInterval(timer);
          setTimeout(() => {
            setProgress(100);
            setTimeout(() => {
              setProgress(0);
              res();
            }, 300);
          }, 500);
        } else {
          setProgress(Math.min(92, Math.floor(p)));
        }
      }, 220);
    });
  }, []);

  const showResult = useCallback((data) => {
    setLastResult(data);
    const verdict = data.verdict || data.result || 'Неизвестно';
    const confidence = data.confidence !== undefined ? data.confidence : (data.confidence_pct || '—');
    const details = data.details || {};
    const ts = data.timestamp || new Date().toISOString();

    let html = `<div><strong>Вердикт: <span style="color:var(--accent)">${escapeHtml(verdict)}</span></strong>
      <div style="color:var(--muted);margin-top:8px">Уверенность: ${escapeHtml(String(confidence))}%<br/>Время анализа: ${escapeHtml(new Date(ts).toLocaleString())}</div>`;

    html += '<details style="margin-top:8px"><summary style="color:var(--accent)">Детали</summary>';
    html += '<ul style="color:var(--muted);padding-left:18px;margin-top:8px">';
    for (const k in details) {
      html += `<li>${escapeHtml(k)}: ${escapeHtml(String(details[k]))}</li>`;
    }
    html += '</ul></details>';

    html += `<details style="margin-top:8px"><summary style="color:var(--muted)">JSON ответа (от API)</summary><pre style="color:var(--muted);white-space:pre-wrap;max-height:160px;overflow:auto;padding:8px;background:rgba(0,0,0,0.03);border-radius:8px;margin-top:6px">${escapeHtml(JSON.stringify(data, null, 2))}</pre></details>`;
    html += '</div>';
    setResultHtml(html);
  }, []);

  const analyzeFile = useCallback(async () => {
    setError(null);
    setLastResult(null);
    setIsAnalyzing(true);

    if (!currentFile) {
      setResultHtml('<div role="alert" style="color:var(--muted)">Пожалуйста, загрузите файл для анализа.</div>');
      setIsAnalyzing(false);
      return;
    }

    setResultHtml('<div class="result-skeleton"><div class="line" style="width:40%"></div><div class="line" style="width:70%"></div><div class="line" style="width:50%"></div></div>');

    try {
      await fakeProgress();
      const prob = (Math.random() * 0.6 + 0.28);
      const verdict = prob > 0.6 ? 'Подозрительно (высокая вероятность подделки)' : (prob > 0.4 ? 'Наличие артефактов' : 'С большой вероятностью оригинал');
      const details = {
        compressionArtifacts: Math.random() > 0.5,
        noiseMismatch: Math.random() > 0.6,
        metadataTampered: Math.random() > 0.7,
      };
      const demo = { verdict, confidence: Math.round(prob * 100), details, timestamp: new Date().toISOString() };
      showResult(demo);
    } catch (err) {
      console.error(err);
      setError(err.message || String(err));
      setResultHtml(`<div role="alert" style="color:var(--muted)">Ошибка: ${escapeHtml(err.message || String(err))}</div>`);
    } finally {
      setIsAnalyzing(false);
    }
  }, [currentFile, fakeProgress, showResult]);

  const resetFile = useCallback(() => {
    setCurrentFile(null);
    setLastResult(null);
    setMetaText('Файл не выбран');
    setResultHtml('Загрузите файл и нажмите «Анализировать» — в демо будет показано фиктивное резюме.');
    setProgress(0);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    clearPreviewObjectUrl();
    if (thumbVideoRef.current) {
      try { thumbVideoRef.current.pause(); thumbVideoRef.current.src = ''; } catch {}
    }
  }, [clearPreviewObjectUrl]);

  const downloadPdf = useCallback(() => {
    if (!lastResult) return;
    const doc = new jsPDF({ unit: 'pt' });
    doc.setFontSize(14);
    doc.text('ЗОРГ — Отчет анализа', 40, 48);
    doc.setFontSize(11);

    const lines = [
      `Файл: ${currentFile ? currentFile.name : '—'}`,
      `Вердикт: ${lastResult.verdict || ''}`,
      `Уверенность: ${lastResult.confidence !== undefined ? lastResult.confidence + '%' : '—'}`,
      `Время: ${lastResult.timestamp ? new Date(lastResult.timestamp).toLocaleString() : new Date().toLocaleString()}`,
      '',
      'Детали:'
    ];

    let y = 80;
    doc.setFontSize(11);
    lines.forEach((ln) => {
      doc.text(ln, 40, y);
      y += 18;
    });

    const detailsString = JSON.stringify(lastResult.details || {}, null, 2);
    const wrapped = doc.splitTextToSize(detailsString, 520);
    wrapped.forEach((ln) => {
      doc.text(ln, 40, y);
      y += 12;
      if (y > 740) {
        doc.addPage();
        y = 40;
      }
    });

    doc.save('zorg-report.pdf');
  }, [lastResult, currentFile]);

  const onDropzoneKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="main-container">
      {/* SПропустить ссылку для повышения доступности */}
      <a href="#main" className="sr-only" id="skiplink">
        Пропустить навигацию
      </a>

      {/* Верхняя навигация */}
      <div className="topbar">
        <header className="nav" role="banner">
          <div className="brand">
            <div className="logo">Z</div>
            <div className="brand-text">
              <h1>ЗОРГ</h1>
              <p>AI — проверка подлинности</p>
            </div>
          </div>

          <button 
            className={`burger ${isMobileMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Открыть меню"
            aria-expanded={isMobileMenuOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <nav aria-label="Главная навигация">
            <ul className="nav-menu">
              
              <li><a href="#pricing" data-target="pricing">Тарифы</a></li>
              <li><a href="#product" data-target="product">Описание продукта</a></li>
              <li><a href="#examples" data-target="examples">Примеры использования</a></li>
              <li><a className="cta" href="#try" data-target="try">Попробовать</a></li>
            </ul>
          </nav>
        </header>
      </div>

      {/* Мобильное меню */}
      <div className={`mobile-menu ${isMobileMenuOpen ? 'active' : ''}`}>
        
        <a href="#pricing" data-target="pricing">Тарифы</a>
        <a href="#product" data-target="product">Описание продукта</a>
        <a href="#examples" data-target="examples">Примеры использования</a>
        <a className="cta" href="#try" data-target="try">Попробовать</a>
      </div>

      <main id="main" className="wrap">
        {/* Hero раздел */}
        <section className="hero" id="home">
          <div className="hero-content">
            <h1 className="hero-title">
              ЗОРГ — Сервис определения подлинности цифрового контента
            </h1>
            <p className="hero-description">
              Быстрая проверка, прозрачные результаты и API для интеграции в ваш продукт. 
              Выявляет манипуляции, дипфейки и подделки метаданных.
            </p>
            
            <div className="btn-group">
              <button className="btn primary" data-target="try">
                Попробовать бесплатно
              </button>
              <a className="btn ghost" href="#product" data-target="product">
                Узнать подробнее
              </a>
            </div>

            <div style={{ color: 'var(--muted)', fontSize: '14px', marginTop: '8px' }}>
              Интеграция: простой REST API • Поддержка изображений и видео • SLA и корпоративные тарифы
            </div>
          </div>

          <div className="head-section">
            <div className="head-container">
              <div className="head-wrapper">
                <div className="head">
                  <div className="grid"></div>
                  <div className="scan"></div>
                  <div className="face-lines">
                    <svg viewBox="0 0 200 200" preserveAspectRatio="none">
                      <path d="M30 120 Q70 60 100 60 Q130 60 170 120" />
                      <path d="M45 140 Q65 120 100 120 Q135 120 155 140" />
                      <path d="M70 90 Q85 80 100 82 Q115 84 130 90" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="stats-panel">
              <div className="stat-card">
                <span className="stat-value">0.2s</span>
                <span className="stat-label">Среднее время анализа</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">99.3%</span>
                <span className="stat-label">Точность обнаружения</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">API</span>
                <span className="stat-label">REST / SDK</span>
              </div>
            </div>
          </div>
        </section>

        {/* Раздел Попробуйте */}
        <section className="section" id="try">
          <div className="section-header">
            <h2 className="section-title">Попробовать бесплатно</h2>
            <p className="section-subtitle">
              Загрузите фото или видео — получите отчёт о подлинности.
            </p>
          </div>

          <div className="upload-section">
            <div className="upload-container">
              <div
                ref={dropzoneRef}
                className={`drop-zone ${isDragging ? 'drag-over' : ''}`}
                tabIndex="0"
                role="button"
                aria-label="Перетащите файл сюда или нажмите чтобы выбрать"
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={onDropzoneKeyDown}
              >
                <div className="drop-zone-icon">
                  📁
                </div>
                <div className="drop-zone-content">
                  <h4>Перетащите файл сюда</h4>
                  <p>Поддерживаемые форматы: изображения и видео — макс 200 МБ</p>
                </div>
                <button className="btn ghost" type="button">
                  Выбрать файл
                </button>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*,video/*"
                className="hidden"
                onChange={onFileInputChange}
                aria-hidden="true"
              />

              <div className="preview-area">
                <div className="file-info">
                  <div className="file-meta">{metaText}</div>
                  
                  {progress > 0 && (
                    <div className="progress-container">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill" 
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                      <div style={{ color: 'var(--muted)', fontSize: '12px' }}>
                        Загрузка: {progress}%
                      </div>
                    </div>
                  )}

                  <div style={{ display: currentFile ? 'block' : 'none', marginBottom: '16px' }}>
                    <img 
                      ref={thumbImgRef} 
                      alt="Превью изображения" 
                      style={{ 
                        maxWidth: '100%', 
                        borderRadius: '8px',
                        display: currentFile && currentFile.type.startsWith('image/') ? 'block' : 'none' 
                      }} 
                    />
                    <video 
                      ref={thumbVideoRef} 
                      controls 
                      style={{ 
                        display: currentFile && currentFile.type.startsWith('video/') ? 'block' : 'none', 
                        maxWidth: '100%',
                        borderRadius: '8px'
                      }} 
                      aria-label="Превью видео"
                    ></video>
                  </div>
                </div>

                <div className="analysis-controls">
                  <select aria-label="Режим анализа">
                    <option value="quick">Быстрый анализ</option>
                    <option value="deep">Глубокий анализ (медленнее)</option>
                  </select>

                  <button 
                    type="button" 
                    className="btn primary" 
                    onClick={analyzeFile} 
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? 'Анализ...' : 'Анализировать'}
                  </button>
                  
                  <button 
                    type="button" 
                    className="btn ghost" 
                    onClick={resetFile} 
                    disabled={isAnalyzing}
                  >
                    Сброс
                  </button>
                </div>

                <div className="mt-8">
                  <div dangerouslySetInnerHTML={{ __html: resultHtml }} />
                  
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '16px' }}>
                    <button 
                      onClick={downloadPdf} 
                      className="btn ghost" 
                      style={{ display: lastResult ? 'inline-flex' : 'none' }} 
                      disabled={!lastResult}
                    >
                      Экспорт PDF
                    </button>
                    {error && (
                      <div role="alert" style={{ color: '#ff6b6b', fontSize: '14px' }}>
                        {error}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Раздел цен */}
        <section className="section" id="pricing">
          <div className="section-header">
            <h2 className="section-title">Тарифы</h2>
            <p className="section-subtitle">
              Выберите подходящий план для ваших нужд.
            </p>
          </div>

          <div className="pricing-grid">
            <div className="pricing-card">
              <h3>Free</h3>
              <div className="price-amount">0 ₽</div>
              <p className="price-description">Для тестирования и ознакомления</p>
              <button className="btn primary" onClick={() => navigate('/auth')}>
                Попробовать
              </button>
            </div>

            <div className="pricing-card">
              <h3>Startup</h3>
              <div className="price-amount">4990 ₽/мес</div>
              <p className="price-description">Для стартапов и небольших команд</p>
              <button className="btn primary" onClick={() => navigate('/auth')}>
                Подключить
              </button>
            </div>

            <div className="pricing-card">
              <h3>Enterprise</h3>
              <div className="price-amount">По запросу</div>
              <p className="price-description">On-prem, SLA, индивидуальная модель и поддержка</p>
              <a className="btn primary" href="mailto:sales@zorg.ai">
                Связаться
              </a>
            </div>
          </div>
        </section>

 {/* Раздел продукции */}
<section className="section" id="product">
  <div className="section-header">
    <h2 className="section-title">Описание продукта</h2>
    <p className="section-subtitle">
      Как работает ЗОРГ и какие данные возвращает.
    </p>
  </div>

  <div className="cards-grid">
    <div className="feature-card">
      <img className="feature-icon" src="/assets/1214.png" alt="Иконка анализа" />
      <h4>Что анализируется</h4>
      <p>
        Пиксели, шумовые профили, метаданные, аудиодорожки, кадры видео — 
        всё это сопоставляется с известными шаблонами манипуляций.
      </p>
    </div>

    <div className="feature-card">
      <img className="feature-icon" src="/assets/report-icon.png" alt="Иконка отчёта" />
      <h4>Отчёт</h4>
      <p>
        Процент уверенности, список найденных артефактов, временная шкала (для видео) 
        и рекомендации по дальнейшим действиям.
      </p>
    </div>

    <div className="feature-card">
      <img className="feature-icon" src="/assets/integration-icon.png" alt="Иконка интеграции" />
      <h4>Интеграция</h4>
      <p>
        REST API, Webhook, SDK — примеры кода и демо-интерфейс для тестов.
      </p>
    </div>

    <div className="feature-card">
      <img className="feature-icon" src="/assets/security-icon.png" alt="Иконка безопасности" />
      <h4>Безопасность и конфиденциальность</h4>
      <p>
        Опциональная локальная обработка, шифрование в пути и на хранении, 
        политики удаления данных.
      </p>
    </div>

    {/* Новая карточка 1 */}
    <div className="feature-card">
      <img className="feature-icon" src="/assets/formats-icon.png" alt="Иконка форматов" />
      <h4>Поддержка форматов</h4>
      <p>
        JPEG, PNG, MP4, AVI и другие популярные форматы изображений и видео. 
        Автоматическое распознавание и обработка.
      </p>
    </div>

    {/* Новая карточка 2 */}
    <div className="feature-card">
      <img className="feature-icon" src="/assets/scalability-icon.png" alt="Иконка масштабируемости" />
      <h4>Масштабируемость</h4>
      <p>
        Обработка больших объёмов данных для enterprise-клиентов, 
        интеграция с облачными сервисами и API для автоматизации.
      </p>
    </div>
  </div>
</section>

        {/* Раздел примеров */}
        <section className="section" id="examples">
          <div className="section-header">
            <h2 className="section-title">Примеры использования</h2>
            <p className="section-subtitle">
              Кейсы и идеи, где ЗОРГ помогает сократить риски.
            </p>
          </div>

          <div className="examples-scroll">
            <div className="example-card">
              <h4>Проверка документов</h4>
              <p>
                Анализ паспорта, водительских удостоверений и других ID — 
                проверка печатей, фото и совпадения лица.
              </p>
            </div>
            <div className="example-card">
              <h4>Соцсети</h4>
              <p>
                Проверка заявлений и видео-инцидентов перед модерацией и публикацией.
              </p>
            </div>
            <div className="example-card">
              <h4>Медиа и журналистика</h4>
              <p>
                Проверка источников и оригинальности материалов перед публикацией новостей.
              </p>
            </div>
            <div className="example-card">
              <h4>Право и аудит</h4>
              <p>
                Судебная экспертиза и цепочка доказательств — отчёты пригодны для внутренней аудиторской проверки.
              </p>
            </div>
          </div>
        </section>
      </main>

{/* футер */}
<footer className="footer">
  <div className="footer-grid">
    <div className="footer-column">
      <a href="/" className="footer-logo">
        <div className="logo">Z</div>
        ЗОРГ
      </a>
      <p className="footer-description">
        Нейросеть для проверки подлинности фото и видео. Обнаруживаем дипфейки, манипуляции и подделки с помощью AI.
      </p>
    </div>

    <div className="footer-column">
      <div className="footer-nav-title">Навигация</div>
      <ul className="footer-nav-list">
        <li><a href="#pricing" className="footer-nav-link" data-target="pricing">Тарифы</a></li>
        <li><a href="#product" className="footer-nav-link" data-target="product">Продукт</a></li>
        <li><a href="#examples" className="footer-nav-link" data-target="examples">Примеры</a></li>
        <li><a href="/auth" className="footer-nav-link">Войти</a></li>
      </ul>
    </div>

    {/* НОВЫЙ РАЗДЕЛ - ИНФОРМАЦИЯ */}
    <div className="footer-column">
      <div className="footer-nav-title">Информация</div>
      <ul className="footer-nav-list">
        <li><a href="/privacy" className="footer-nav-link">Политика конфиденциальности</a></li>
        <li><a href="/license" className="footer-nav-link">Лицензионное соглашение</a></li>
        <li><a href="/terms" className="footer-nav-link">Общее положение</a></li>
      </ul>
    </div>

    <div className="footer-column">
      <div className="footer-nav-title">Социальные сети</div>
      <div className="footer-social-icons">
        <a href="https://t.me/zorg_ai" aria-label="Telegram">
          <svg className="footer-social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.93-9.41-6.36 2.61c-.31.13-.09.51.24.37l1.59-.59c.25-.09.52-.06.73.08l1.18 1.11c.24.23.63.13.72-.19l3.07-6.05c.1-.2.37-.22.49-.03l.01.03c.11.2.02.47-.19.57z"/>
          </svg>
        </a>
        <a href="https://x.com/zorg_ai" aria-label="X (Twitter)">
          <svg className="footer-social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M18.244 2.25h3.305l-7.02 8.03 8.237 10.97h-6.633l-5.193-6.793-5.928 6.793H2.706l7.494-8.58-7.925-10.62h6.805l4.695 6.22 5.469-6.22zm-1.188 17.28h1.83L7.28 4.322H5.33l11.726 15.208z"/>
          </svg>
        </a>
        <a href="https://github.com/zorg-ai" aria-label="GitHub">
          <svg className="footer-social-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
        </a>
      </div>
    </div>
  </div>

  <div className="footer-bottom">
    <div className="footer-copyright">
      © ЗОРГ 2025 — Все права защищены
    </div>
    <div className="footer-contact">
      Контакты: <a href="mailto:Revo_foundation@mail.ru">Revo_foundation@mail.ru</a>
    </div>
  </div>
</footer>
    </div>
  );
};

export default MainPage;