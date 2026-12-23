# HashLab

A small browser app for checking password strength and generating passwords or passphrases. Everything runs locally in your tab.

Live demo: https://ahmedstorm.github.io/HashLab

## What it does

- Live stats as you type (length, pool, groups, entropy, guess time)
- Actually catches weak stuff like `password123`, leet swaps, `qwerty`/`1234`, dates, and repeats (hover entropy to see raw vs adjusted)
- Switch between MD5, SHA-256, bcrypt, and Argon2id to see how crack time changes
- Quick table comparing random passwords vs 6/10-word passphrases
- Password & passphrase generator
- Show/Hide toggle + `idle`/`ready` badge

## Notes

Estimates are rough assumptions not real hardware benchmarks.
