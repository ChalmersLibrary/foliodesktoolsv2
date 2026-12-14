import { useAuthStore } from '~/store/auth'

// Hanterar fel från $fetch. Utgången eller ogiltig inloggning (401/403) loggar ut
// och skickar till inloggningssidan; övriga fel returnerar ett meddelande att visa.
export const handleFetchError = (error: any): string | null => {
  const status = error?.response?.status ?? error?.statusCode
  if (status === 401 || status === 403) {
    useAuthStore().logUserOut()
    navigateTo('/login')
    return null
  }
  console.error(error)
  return 'Något gick fel när listan skulle hämtas. Försök igen.'
}
