import { beforeEach,expect,it,vi } from "vitest";
const {rpc}=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{rpc}}));
import {buyPet,openLevelGift} from "@/lib/data";
beforeEach(()=>rpc.mockReset());
it("charges the 100 jeton pet price through the database",async()=>{rpc.mockResolvedValue({data:0,error:null});expect(await buyPet(4)).toBe(0);expect(rpc).toHaveBeenCalledWith("buy_pet",{_pet:4});});
it("does not grant a pet when the balance is insufficient",async()=>{rpc.mockResolvedValue({data:null,error:{message:"Yeterli jetonun yok"}});await expect(buyPet(4)).rejects.toThrow("Yeterli jetonun yok");});
it("does not grant jeton-only level gifts while reward frames are pending",async()=>{rpc.mockResolvedValue({data:null,error:{message:"Hediye çerçeveleri hazırlanıyor; kutu açma henüz başlamadı"}});await expect(openLevelGift(2)).rejects.toThrow("Hediye çerçeveleri hazırlanıyor");});
