workflow {
    def a = [3, 1, 2, 3, 1]
    def r = a.sort()
    println(a)
    println(r)
    r << 9
    println(a)
    def b = [3, 1, 2, 3, 1]
    def c = b.sort(false)
    println(b)
    println(c)
    def d = [3, 1, 2, 3, 1]
    def e = d.unique()
    println(d)
    println(e)
    e << 7
    println(d)
    def f = [3, 1, 2, 3, 1]
    def g = f.unique(false)
    println(f)
    println(g)
    def h = ['bb', 'a', 'ccc']
    println(h.sort { s -> -s.size() })
    println(h)
    def i = [3, 1, 2]
    println(i.sort { x, y -> y <=> x })
    println(i)
    def j = ['aa', 'b', 'cc']
    println(j.unique { s -> s.size() })
    println(j)
    def j2 = ['aa', 'b', 'cc']
    println(j2.unique(false) { s -> s.size() })
    println(j2)
    def k = [3, 1, 2, 5, 4]
    println(k.unique { x, y -> x % 2 <=> y % 2 })
    println(k)
    def m = [3, 1, 2]
    println(m.sort(false) { x, y -> y <=> x })
    println(m)
    def n = [2, 1]
    println(n.sort(true))
    println(n)
    println([].sort())
    println(['b', 'a'].sort())
    println([[2, 'a'], [1, 'b']].sort { p -> p[0] })
    println([[1, [2]], [3]].flatten())
    println([[a: 1], [[2]], 'xy', null].flatten())
    def o = [[1], [2]]
    def q = o.flatten()
    q << 5
    println(o)
    println(q)
}
