<template>
  <!-- Глобальная обертка с теплым бумажным фоном -->
  <div class="min-h-screen bg-paper text-graphite font-body flex flex-col">
    
    <!-- Шапка сайта (Header) -->
    <header class="flex items-center justify-between px-8 py-6 border-b border-[#E5E2DA]">
      <router-link to="/" class="font-display font-medium text-2xl tracking-tight hover:text-accent transition">
        без шаблона.
      </router-link>
      
      <!-- Навигация (скрыта на мобильных, видна на ПК) -->
      <nav class="hidden md:flex gap-8 text-sm font-medium">
        <router-link to="/" class="hover:text-accent transition">Каталог</router-link>
        <router-link to="/dashboard" class="hover:text-accent transition">Моё обучение</router-link>
      </nav>

      <!-- Кнопка входа -->
      <router-link 
        to="/auth/login" 
        class="bg-graphite text-white px-6 py-3 rounded-btn text-sm font-medium hover:bg-black transition flex items-center gap-2"
      >
        Войти <span>↗</span>
      </router-link>
    </header>

    <!-- Основная область контента -->
    <main class="flex-grow">
      <router-view />
    </main>

    <!-- Подвал (Footer) -->
    <footer class="border-t border-[#E5E2DA] mt-auto py-6 px-8 flex justify-between text-xs text-secondary">
      <span>БЕЗ ШАБЛОНА / ОНЛАЙН-ШКОЛА</span>
      <span>Учиться. Пробовать. Делать по-своему.</span>
    </footer>
  </div>
</template>