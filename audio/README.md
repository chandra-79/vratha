# Spoken mantra guides

The `.m4a` files are synthetic spoken guides, generated locally using the macOS Hindi voice **Lekha** at 105 words per minute and converted to AAC with `afconvert`. They are not recordings of a singer or traditional Vedic recitation. The interface labels them accordingly.

`ganga.m4a` uses the Telugu voice **Geeta** at 120 words per minute, because the Hindi voice drops short vowels inside Sanskrit words. No recording of this verse with an open licence was found (Internet Archive, 2026-12-24).

Each file contains exactly one repetition of the matching Devanagari text in `practices.js`. The audio player repeats it up to the shared daily target; only a completed recording increments the selected practice's count.

Example generation:

```sh
say -v Lekha -r 105 -o /tmp/rama.aiff 'ॐ श्री रामाय नमः।'
afconvert -f m4af -d aac /tmp/rama.aiff audio/rama.m4a
```

Text references:

- Rama, Krishna (Maha Mantra), Hanuman, Shiva, Maha Mrityunjaya, Narayana, Durga, Lakshmi, Saraswati, and Subrahmanya: [The Divine Life Society — Mantras for Japa](https://www.dlshq.org/teachings/japa-yoga/). The Maha Mantra is stored in the widely chanted Hare Krishna-first order; the reference lists the Hare Rama line first.
- Gayatri: [Sri Sathya Sai International Organization — Gayatri Mantra](https://www.sathyasai.org/gayatri-mantra)

The short English meaning descriptions are summaries. Telugu is a script rendering of the corresponding mantra. Ganapati's existing recordings and reference sheets remain separate and unchanged.
