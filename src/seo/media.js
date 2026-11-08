// Media referenced by the structured data (src/seo/schema.js).
// Imported through Vite so the build supplies the final hashed URLs.
import hero from '@/assets/images/venue/panoramic-catering-table.jpg'
import loftZone from '@/assets/images/venue/loft-evening-table.jpg'
import panoramicZone from '@/assets/images/venue/panoramic-long-table.jpg'
import photoWall from '@/assets/images/venue/photo-wall-balloons.jpg'
import feast from '@/assets/images/venue/loft-feast-table.jpg'
import loftVideo from '@/assets/videos/loft-lights.mp4'
import loftVideoPoster from '@/assets/images/venue/loft-lights-poster.jpg'
import panoramicVideo from '@/assets/videos/panoramic-table.mp4'
import panoramicVideoPoster from '@/assets/images/venue/panoramic-table-poster.jpg'

export const seoMedia = {
  // key → { url, width, height, altKey (i18n key for the caption) }
  images: {
    hero: { url: hero, width: 1125, height: 2000, altKey: 'photo.hero' },
    loftZone: { url: loftZone, width: 900, height: 1600, altKey: 'space.loft.name' },
    panoramicZone: { url: panoramicZone, width: 1200, height: 1600, altKey: 'space.panoramic.name' },
    photoWall: { url: photoWall, width: 1200, height: 1600, altKey: 'photo.about' },
    feast: { url: feast, width: 1200, height: 1600, altKey: 'photo.loftFeast' }
  },
  videos: {
    loft: { url: loftVideo, poster: loftVideoPoster, width: 720, height: 1280, seconds: 8, altKey: 'photo.loftVideo' },
    panoramic: { url: panoramicVideo, poster: panoramicVideoPoster, width: 720, height: 1280, seconds: 10, altKey: 'photo.panoVideo' }
  }
}
