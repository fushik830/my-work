(function (window, document) {
  'use strict';

  var App = window.App;

  function init() {
    var themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () { App.toggleTheme(); });

    App.delegate(document, 'click', '[data-nav]', function (e, btn) {
      var name = btn.getAttribute('data-nav');
      if (!name) return;
      e.preventDefault();
      var host = document.getElementById('modalHost');
      if (host && host.innerHTML) host.innerHTML = '';
      App.go(name);
    });

    App.start();

    if (App.reminders) {
      App.reminders.startWatcher();
      setTimeout(function () { App.reminders.checkDue(); }, 1200);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) App.reminders.checkDue();
      });
    }

    if (!App.store.get('welcomeShown', false)) {
      App.store.set('welcomeShown', true);
      setTimeout(function () {
        if (!App.settings().apiKey) {
          App.toast('欢迎来漫游 · 先到「设置」填上你的 AI 接口');
        } else {
          App.toast('欢迎回来，今天想去哪儿？');
        }
      }, 900);
    }

    window.addEventListener('online', function () { App.toast('网络回来了'); });
    window.addEventListener('offline', function () { App.toast('网络好像断了，AI 暂时不能用', 'warn'); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(window, document);