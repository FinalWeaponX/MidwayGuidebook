// Java 21 + com.skadistats:clarity:5.0.2. Input is a decompressed Dota 2 replay.
// Only aggregate peaks and the game build are emitted. No player identities.
import java.util.Map;
import java.util.HashMap;
import java.nio.file.Path;
import skadistats.clarity.processor.entities.OnEntityCreated;
import skadistats.clarity.processor.entities.OnEntityUpdated;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.processor.runner.SimpleRunner;
import skadistats.clarity.model.Entity;
import skadistats.clarity.model.FieldPath;
import skadistats.clarity.source.MappedFileSource;

public class ReplayAudit {
    private int version, maxHp, maxMana, maxGold, maxWorth;
    private final Map<String,Integer> balances = new HashMap<>();

    @OnEntityCreated(classPattern="CDOTA_Unit_Hero_Invoker|CDOTA_DataRadiant")
    public void create(Context ctx, Entity e) {
        version = ctx.getGameVersion();
        if (e.getDtClass().getDtName().endsWith("Invoker")) invoker(e, null, 0);
    }

    @OnEntityUpdated(classPattern="CDOTA_Unit_Hero_Invoker")
    public void invoker(Entity e, FieldPath[] fields, int count) {
        maxHp = Math.max(maxHp, e.getInt("m_iMaxHealth"));
        maxMana = Math.max(maxMana, Math.round(e.getFloat("m_flMaxMana")));
    }

    @OnEntityUpdated(classPattern="CDOTA_DataRadiant")
    public void economy(Entity e, FieldPath[] fields, int count) {
        for (int i = 0; i < count; i++) {
            var key = e.getNameForFieldPath(fields[i]);
            if (key.endsWith(".m_iNetWorth")) maxWorth = Math.max(maxWorth, e.getInt(fields[i]));
            if (key.endsWith(".m_iReliableGold") || key.endsWith(".m_iUnreliableGold")) {
                balances.put(key, e.getInt(fields[i]));
                String prefix = key.substring(0, key.lastIndexOf('.') + 1);
                int gold = balances.getOrDefault(prefix + "m_iReliableGold", 0)
                         + balances.getOrDefault(prefix + "m_iUnreliableGold", 0);
                maxGold = Math.max(maxGold, gold);
            }
        }
    }

    public static void main(String[] args) throws Exception {
        for (String path : args) {
            ReplayAudit a = new ReplayAudit();
            try (var source = new MappedFileSource(path)) {
                new SimpleRunner(source).runWith(a);
            }
            if (a.version <= 0 || a.maxWorth <= 0) throw new IllegalStateException("Incomplete replay " + path);
            System.out.printf("%s %d %d %d %d %d%n", Path.of(path).getFileName().toString().replace(".dem",""),
                    a.version, a.maxHp, a.maxMana, a.maxGold, a.maxWorth);
        }
    }
}
