<script setup>
import { site } from '@/config/site'
import { useReveal } from '@/composables/useReveal'
import HeroSection from '@/components/HeroSection.vue'
import SpacesSection from '@/components/SpacesSection.vue'
import CinemaSection from '@/components/CinemaSection.vue'
import GallerySection from '@/components/GallerySection.vue'
import BookingSection from '@/components/BookingSection.vue'
import PricingSection from '@/components/PricingSection.vue'
import ReviewsSection from '@/components/ReviewsSection.vue'
import AboutSection from '@/components/AboutSection.vue'
import RulesSection from '@/components/RulesSection.vue'
import FaqSection from '@/components/FaqSection.vue'
import ContactSection from '@/components/ContactSection.vue'

useReveal()
</script>

<template>
  <HeroSection />
  <SpacesSection />
  <CinemaSection />
  <GallerySection />
  <BookingSection />
  <PricingSection v-if="site.showPricing" />
  <ReviewsSection />
  <AboutSection />
  <RulesSection />
  <FaqSection />
  <ContactSection />
</template>
