import { revalidatePath, revalidateTag } from 'next/cache'

/**
 * Drop every cached page and the cached grant list, so changes to opportunities
 * or funders show up on the next visit. Public pages are otherwise cached for a
 * day: call this after anything that changes that data.
 */
export function refreshPublicPages() {
  revalidateTag('opportunities')
  revalidatePath('/', 'layout')
}
