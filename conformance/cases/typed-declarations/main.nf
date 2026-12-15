def upper(String s) {
    s.toUpperCase()
}

def double_(int n) {
    n * 2
}

def add(a, b = 2) {
    a + b
}

def pick(Map m, String k = 'z') {
    m[k]
}

String label(x) {
    "label ${x}"
}

int identity(x) {
    x
}

def span(a, b = 2, c = a + b) {
    [a, b, c]
}

def sizes(List<String> xs, Map<String, Integer> m = [:]) {
    xs.size() + m.size()
}

workflow {
    String s = 'x'
    int n = 3
    Integer m = 4
    boolean b = true
    Boolean c = false
    List l = [1]
    Map mp = [a: 1]
    Object o = 5
    println("${s} ${n} ${m} ${b} ${c} ${l} ${mp} ${o}")
    double d = 1
    println(d)
    int whole = 3.7
    println(whole)
    String text = 5
    println(text + 1)
    List<String> xs = ['a', 1]
    println(xs)
    String nothing
    println(nothing)
    println(upper('a'))
    println(double_(2))
    println(double_(2.5))
    println(add(1))
    println(add(1, 5))
    println(pick([z: 9]))
    println(pick([y: 8], 'y'))
    println(label(1))
    println(identity('kept'))
    println(span(1))
    println(span(1, 5))
    println(span(1, 5, 0))
    println(sizes(['a']))
}
