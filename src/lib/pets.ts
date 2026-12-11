import p01 from "@/assets/pets/pet-01.png.asset.json";
import p02 from "@/assets/pets/pet-02.png.asset.json";
import p03 from "@/assets/pets/pet-03.png.asset.json";
import p04 from "@/assets/pets/pet-04.png.asset.json";
import p05 from "@/assets/pets/pet-05.png.asset.json";
import p06 from "@/assets/pets/pet-06.png.asset.json";
import p07 from "@/assets/pets/pet-07.png.asset.json";
import p08 from "@/assets/pets/pet-08.png.asset.json";
import p09 from "@/assets/pets/pet-09.png.asset.json";
import p10 from "@/assets/pets/pet-10.png.asset.json";
import p11 from "@/assets/pets/pet-11.png.asset.json";
import p12 from "@/assets/pets/pet-12.png.asset.json";
import p13 from "@/assets/pets/pet-13.png.asset.json";
import p14 from "@/assets/pets/pet-14.png.asset.json";
import p15 from "@/assets/pets/pet-15.png.asset.json";
import p16 from "@/assets/pets/pet-16.png.asset.json";
import p17 from "@/assets/pets/pet-17.png.asset.json";
import p18 from "@/assets/pets/pet-18.png.asset.json";
import p19 from "@/assets/pets/pet-19.png.asset.json";
import p20 from "@/assets/pets/pet-20.png.asset.json";
import p21 from "@/assets/pets/pet-21.png.asset.json";
import p22 from "@/assets/pets/pet-22.png.asset.json";
import p23 from "@/assets/pets/pet-23.png.asset.json";
import p24 from "@/assets/pets/pet-24.png.asset.json";
import p25 from "@/assets/pets/pet-25.png.asset.json";
import p26 from "@/assets/pets/pet-26.png.asset.json";
import p27 from "@/assets/pets/pet-27.png.asset.json";
import p28 from "@/assets/pets/pet-28.png.asset.json";

export const PETS = [
  { id: 1, name: "Minik Kedi", url: p01.url },
  { id: 2, name: "Shiba", url: p02.url },
  { id: 3, name: "Husky", url: p03.url },
  { id: 4, name: "Tilki", url: p04.url },
  { id: 5, name: "Panda", url: p05.url },
  { id: 6, name: "Creeper", url: p06.url },
  { id: 7, name: "Enderman", url: p07.url },
  { id: 8, name: "Ejderha", url: p08.url },
  { id: 9, name: "Atkılı Penguen", url: p09.url },
  { id: 10, name: "Aksolotl", url: p10.url },
  { id: 11, name: "Tavuk", url: p11.url },
  { id: 12, name: "Ördek", url: p12.url },
  { id: 13, name: "Hamster", url: p13.url },
  { id: 14, name: "Kaplumbağa", url: p14.url },
  { id: 15, name: "Kurbağa", url: p15.url },
  { id: 16, name: "Kutudaki Kedi", url: p16.url },
  { id: 17, name: "Uykucu Husky", url: p17.url },
  { id: 18, name: "Beyaz Kedi", url: p18.url },
  { id: 19, name: "Kara Kedi", url: p19.url },
  { id: 20, name: "Hayalet", url: p20.url },
  { id: 21, name: "Tavşan", url: p21.url },
  { id: 22, name: "Tombul Hamster", url: p22.url },
  { id: 23, name: "Minik Penguen", url: p23.url },
  { id: 24, name: "Büyücü Kedi", url: p24.url },
  { id: 25, name: "Mavi Slime", url: p25.url },
  { id: 26, name: "Blok Tilki", url: p26.url },
  { id: 27, name: "Robo Kedi", url: p27.url },
  { id: 28, name: "Kor Ejder", url: p28.url },
];

export function petById(id: number | null | undefined) {
  return PETS.find((pet) => pet.id === id) ?? null;
}
