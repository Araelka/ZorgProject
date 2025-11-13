// src/components/AuthPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthPage = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSocialLogin = (provider) => {
    setIsLoading(true);
    setTimeout(() => {
      alert(`OAuth: перенаправление на ${provider} (эмуляция)`);
      localStorage.setItem('zorg_user_email', 'demo@example.com');
      localStorage.setItem('zorg_free_attempts', '3');
      navigate('/app');
    }, 800);
  };

  const getCsrfToken = () => {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const csrfToken = getCsrfToken();

    const isLogin = mode === 'login';
    const url = isLogin ? 'api/auth/login' : 'api/auth/register';

    const payload = isLogin
      ? { email, password, remember: rememberMe }
      : { name, email, password, password_confirmation: password };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-XSRF-TOKEN': csrfToken,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        navigate('/app');
      } else {
        const errorMessage =
          data.errors?.email?.[0] ||
          data.errors?.password?.[0] ||
          data.message ||
          'Произошла ошибка при авторизации';
        alert(errorMessage); 
      }
    } catch (error) {
      console.error('Ошибка сети:', error);
      alert('Не удалось подключиться к серверу');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestAccess = () => {
    setIsLoading(true);
    setTimeout(() => {
      localStorage.setItem('zorg_user_email', 'guest@example.com');
      localStorage.setItem('zorg_free_attempts', '3');
      navigate('/app');
    }, 500);
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
  };

  return (
    <div className="auth-container">
      {/* Пропустить ссылку для повышения доступности */}
      <a href="#auth-main" className="sr-only">
        Пропустить навигацию
      </a>

      {/* Простой заголовок */}
      <header className="auth-header">
        <div className="auth-brand">
          <div className="logo">Z</div>
          <div className="auth-brand-text">
            <h1>ЗОРГ</h1>
            <p>AI — проверка подлинности</p>
          </div>
        </div>
      </header>

      <main id="auth-main" className="auth-main">
        <div className="auth-grid">
          {/* Левая панель - Информация */}
          <div className="auth-info-panel">
            <div className="auth-info-content">
              <div className="auth-welcome">
                <h2>Добро пожаловать в ЗОРГ</h2>
                <p className="auth-lead">
                  Создайте аккаунт или войдите, чтобы получить доступ к полному функционалу 
                  проверки изображений и видео на подлинность.
                </p>
              </div>

              <div className="auth-features">
                <div className="auth-feature-card">
                  <div className="auth-feature-icon">🔗</div>
                  <div className="auth-feature-text">
                    <h4>Интеграция REST API и SDK</h4>
                    <p>Легко интегрируйте в ваши приложения</p>
                  </div>
                </div>
                
                <div className="auth-feature-card">
                  <div className="auth-feature-icon">📊</div>
                  <div className="auth-feature-text">
                    <h4>Сохранение истории проверок</h4>
                    <p>Доступ к истории всех анализов</p>
                  </div>
                </div>
                
                <div className="auth-feature-card">
                  <div className="auth-feature-icon">📄</div>
                  <div className="auth-feature-text">
                    <h4>Экспорт отчётов (PDF)</h4>
                    <p>Профессиональные отчеты для клиентов</p>
                  </div>
                </div>
              </div>

              <div className="auth-switch">
                {mode === 'login' ? (
                  <p>
                    Ещё нет аккаунта?{' '}
                    <button 
                      onClick={toggleMode}
                      className="auth-switch-link"
                    >
                      Зарегистрироваться
                    </button>
                  </p>
                ) : (
                  <p>
                    Уже есть аккаунт?{' '}
                    <button 
                      onClick={toggleMode}
                      className="auth-switch-link"
                    >
                      Войти
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Правая панель - Форма авторизации */}
          <div className="auth-form-panel">
            <div className="auth-form-container">
              <div className="auth-form-header">
                <h2>{mode === 'login' ? 'Вход в аккаунт' : 'Создание аккаунта'}</h2>
                <p>Продолжите через социальные сети или email</p>
              </div>

              {/* Вход в систему через социальные сети */}
              <div className="auth-social-buttons">
                <button 
                  className="auth-social-btn google"
                  onClick={() => handleSocialLogin('Google')}
                  disabled={isLoading}
                  aria-label="Войти через Google"
                >
                  <span className="auth-social-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M21.8 10.2h-9v3.6h5.4c-.24 1.44-1.2 2.76-2.64 3.6v2.4h4.26C22.86 18.36 24 14.88 24 12c0-1.32-.24-2.58-.64-3.8z" fill="#4285F4"/>
                      <path d="M12.8 21.6c2.76 0 5.08-0.9 6.76-2.44l-4.26-2.4c-1.2.8-2.72 1.28-4.5 1.28-3.46 0-6.38-2.32-7.44-5.44H0v2.64C1.68 19.72 6.52 21.6 12.8 21.6z" fill="#34A853"/>
                      <path d="M5.36 13.6c-0.28-0.8-0.44-1.64-0.44-2.56s0.16-1.76 0.44-2.56V6.4H0.9C-0.08 8.48-0.08 11.52 0.9 13.6L5.36 13.6z" fill="#FBBC05"/>
                      <path d="M12.8 4.8c1.88 0 3.56.64 4.88 1.88l3.64-3.64C17.88 0.96 15.56 0 12.8 0 6.52 0 1.68 1.92 0.9 6.4l4.46 3.04C6.42 6.12 9.34 4.8 12.8 4.8z" fill="#EA4335"/>
                    </svg>
                  </span>
                  <span className="auth-social-text">Google</span>
                </button>

                <button 
                  className="auth-social-btn github"
                  onClick={() => handleSocialLogin('GitHub')}
                  disabled={isLoading}
                  aria-label="Войти через GitHub"
                >
                  <span className="auth-social-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 .5C5.73.5.9 5.33.9 11.6c0 4.7 3.04 8.68 7.26 10.09.53.1.72-.24.72-.5 0-.25-.01-.9-.01-1.76-2.95.64-3.57-1.2-3.57-1.2-.48-1.2-1.17-1.52-1.17-1.52-.96-.66.07-.64.07-.64 1.06.08 1.62 1.08 1.62 1.08.94 1.6 2.46 1.14 3.06.88.1-.68.36-1.14.66-1.4-2.36-.26-4.84-1.18-4.84-5.26 0-1.16.42-2.1 1.1-2.84-.12-.26-.48-1.32.1-2.76 0 0 .9-.28 2.96 1.08a10.2 10.2 0 012.7-.36 10.2 10.2 0 012.7.36c2.06-1.36 2.96-1.08 2.96-1.08.58 1.44.22 2.5.1 2.76.68.74 1.1 1.68 1.1 2.84 0 4.08-2.5 5-4.88 5.26.38.32.72.96.72 1.94 0 1.4-.01 2.54-.01 2.88 0 .26.18.6.72.5 4.22-1.4 7.26-5.39 7.26-10.09C23.1 5.33 18.27.5 12 .5z" fill="#eaeaea"/>
                    </svg>
                  </span>
                  <span className="auth-social-text">GitHub</span>
                </button>
              </div>

              <div className="auth-divider">
                <span className="auth-divider-line"></span>
                <span className="auth-divider-text">или через email</span>
                <span className="auth-divider-line"></span>
              </div>

              {/* Форма авторизации */}
              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-form-fields">
                  {mode === 'register' && (
                    <div className="auth-field-group">
                      <label htmlFor="name" className="auth-label">
                        Имя
                      </label>
                      <input
                        id="name"
                        type="text"
                        className="auth-input"
                        placeholder="Ваше имя"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={mode === 'register'}
                        autoComplete="name"
                        disabled={isLoading}
                      />
                    </div>
                  )}

                  <div className="auth-field-group">
                    <label htmlFor="email" className="auth-label">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="auth-input"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="auth-field-group">
                    <label htmlFor="password" className="auth-label">
                      Пароль
                    </label>
                    <input
                      id="password"
                      type="password"
                      className="auth-input"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="auth-options">
                  {mode === 'login' && (
                    <div className="auth-remember">
                      <label className="auth-checkbox-label">
                        <input
                          type="checkbox"
                          className="auth-checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          disabled={isLoading}
                        />
                        <span className="auth-checkbox-custom"></span>
                        Запомнить меня
                      </label>
                    </div>
                  )}

                  {mode === 'login' && (
                    <button type="button" className="auth-forgot-link">
                      Забыли пароль?
                    </button>
                  )}
                </div>

                <div className="auth-actions">
                  <button 
                    type="submit" 
                    className={`auth-submit-btn ${isLoading ? 'loading' : ''}`}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="auth-spinner"></span>
                        {mode === 'login' ? 'Вход...' : 'Регистрация...'}
                      </>
                    ) : (
                      mode === 'login' ? 'Войти' : 'Создать аккаунт'
                    )}
                  </button>

                  <button 
                    type="button" 
                    className="auth-toggle-btn"
                    onClick={toggleMode}
                    disabled={isLoading}
                  >
                    {mode === 'login' ? 'Создать аккаунт' : 'Войти в аккаунт'}
                  </button>
                </div>
              </form>

              <div className="auth-guest-section">
                <button 
                  className="auth-guest-btn"
                  onClick={handleGuestAccess}
                  disabled={isLoading}
                >
                  Продолжить как гость (демо)
                </button>
              </div>

              <div className="auth-footer">
                <p>
                  Используя ЗОРГ вы соглашаетесь с{' '}
                  <a href="#" className="auth-footer-link">политикой конфиденциальности</a>{' '}
                  и <a href="#" className="auth-footer-link">условиями использования</a>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;