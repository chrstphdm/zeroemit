def describe(tile: String, oil: Integer) -> String {
    return "${tile}: ${oil}"
}

workflow {
    def a: Integer = 1
    def m = [:]
    def l = []
    m.zone = 'A'
    m['tile'] = 'A01'
    l << 3
    def big = 1_000_000
    def f = 1.5
    def neg = -a
    def t = true
    def nothing = null
    def esc = 'it\'s'
    def path = file('map/terrain.csv')
    println(describe('A01', 42) + m + l + big + f + neg + t + nothing + esc + path.name)
    assert a == 1 : 'a should be 1'
}
