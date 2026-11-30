export async function performStepUp(accountId: string): Promise<void> {
  if (!window.isSecureContext || !('PublicKeyCredential' in window) || !navigator.credentials) {
    throw new StepUpError('Biometric/PIN approval requires HTTPS or localhost and a WebAuthn-capable browser.')
  }
  const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  if (!available) throw new StepUpError('No platform biometric or PIN authenticator is available on this device.')

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'MindEdge', id: location.hostname },
      user: {
        id: crypto.getRandomValues(new Uint8Array(32)),
        name: accountId,
        displayName: 'MindEdge approval',
      },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'discouraged',
        userVerification: 'required',
      },
      attestation: 'none',
      timeout: 60_000,
    },
  })
  if (!credential) throw new StepUpError('Biometric/PIN approval was cancelled or failed.')
}

export class StepUpError extends Error {
  constructor(message: string) { super(message); this.name = 'StepUpError' }
}
