<script setup>
const links = [
  { to: '/students', label: 'Students' },
  { to: '/courses', label: 'Courses' },
  { to: '/enrollments', label: 'Enrollments' },
];
</script>

<template>
  <header class="app-header">
    <div class="container app-header__inner">
      <RouterLink to="/students" class="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <span>Student Management</span>
      </RouterLink>
      <nav aria-label="Main navigation">
        <ul class="nav-list">
          <li v-for="link in links" :key="link.to">
            <RouterLink :to="link.to" class="nav-link" active-class="nav-link--active">{{ link.label }}</RouterLink>
          </li>
        </ul>
      </nav>
    </div>
  </header>
</template>
